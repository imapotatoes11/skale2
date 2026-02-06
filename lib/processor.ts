import type { ProcessConfig, ProcessingState } from "./types";
// Type-only import for TensorFlow.js types (runtime import is dynamic within processImage)
import type * as TF from "@tensorflow/tfjs";

type ProgressCallback = (state: ProcessingState) => void;

/**
 * Process an image using ML models or canvas fallback.
 * 
 * @returns An object containing:
 *   - dataUrl: An object URL created with URL.createObjectURL()
 *   - usedFallback: Whether the canvas fallback was used
 * 
 * @note The caller is responsible for calling URL.revokeObjectURL(dataUrl) 
 * when the URL is no longer needed to prevent memory leaks.
 */

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return false;
    // Verify it's not a lost context
    if (gl instanceof WebGLRenderingContext || gl instanceof WebGL2RenderingContext) {
      return !gl.isContextLost();
    }
    return false;
  } catch {
    return false;
  }
}

async function canvasToBlobAsync(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to create blob"));
    }, "image/png");
  });
}

async function canvasScaleAsync(
  image: HTMLImageElement,
  scale: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth * scale;
  canvas.height = image.naturalHeight * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvasToBlobAsync(canvas);
}

async function canvasDenoiseAsync(image: HTMLImageElement): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d")!;

  // Slight blur to reduce noise
  ctx.filter = "blur(0.5px)";
  ctx.drawImage(image, 0, 0);
  ctx.filter = "none";

  // Blend original back for detail
  ctx.globalAlpha = 0.3;
  ctx.drawImage(image, 0, 0);
  ctx.globalAlpha = 1.0;

  return canvasToBlobAsync(canvas);
}

async function canvasDeblurAsync(image: HTMLImageElement): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d")!;

  // Draw base
  ctx.drawImage(image, 0, 0);

  // Unsharp mask simulation: contrast + subtle sharpen via composite
  ctx.filter = "contrast(1.15) brightness(1.03)";
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(image, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";

  return canvasToBlobAsync(canvas);
}

async function runCanvasFallback(
  image: HTMLImageElement,
  config: ProcessConfig,
  onProgress: ProgressCallback,
): Promise<string> {
  // Report loading phase even for fallback
  onProgress({
    step: "loading-model",
    progress: 1,
    message: "Using canvas fallback (WebGL unavailable)...",
  });

  onProgress({
    step: "inferencing",
    progress: 0.5,
    message: "Processing with canvas fallback...",
  });

  let blob: Blob;
  if (config.purpose === "upscale") {
    blob = await canvasScaleAsync(image, config.scale);
  } else if (config.purpose === "denoise") {
    blob = await canvasDenoiseAsync(image);
  } else {
    blob = await canvasDeblurAsync(image);
  }

  onProgress({
    step: "encoding",
    progress: 1,
    message: "Complete (canvas fallback)",
  });

  return URL.createObjectURL(blob);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadEsrganModel(modelName: string, scale: number): Promise<any> {
  if (modelName === "esrgan-slim") {
    switch (scale) {
      case 3: return (await import("@upscalerjs/esrgan-slim/3x")).default;
      case 4: return (await import("@upscalerjs/esrgan-slim/4x")).default;
      case 8: return (await import("@upscalerjs/esrgan-slim/8x")).default;
      default: return (await import("@upscalerjs/esrgan-slim/2x")).default;
    }
  } else if (modelName === "esrgan-medium") {
    switch (scale) {
      case 3: return (await import("@upscalerjs/esrgan-medium/3x")).default;
      case 4: return (await import("@upscalerjs/esrgan-medium/4x")).default;
      case 8: return (await import("@upscalerjs/esrgan-medium/8x")).default;
      default: return (await import("@upscalerjs/esrgan-medium/2x")).default;
    }
  } else if (modelName === "esrgan-thick") {
    switch (scale) {
      case 3: return (await import("@upscalerjs/esrgan-thick/3x")).default;
      case 4: return (await import("@upscalerjs/esrgan-thick/4x")).default;
      case 8: return (await import("@upscalerjs/esrgan-thick/8x")).default;
      default: return (await import("@upscalerjs/esrgan-thick/2x")).default;
    }
  }
  // Default fallback to esrgan-slim 2x
  return (await import("@upscalerjs/esrgan-slim/2x")).default;
}

export async function processImage(
  image: HTMLImageElement,
  config: ProcessConfig,
  onProgress: ProgressCallback,
): Promise<{ dataUrl: string; usedFallback: boolean }> {
  // Check WebGL
  if (!isWebGLAvailable()) {
    const dataUrl = await runCanvasFallback(image, config, onProgress);
    return { dataUrl, usedFallback: true };
  }

  try {
    // Step 1: Loading model
    onProgress({
      step: "loading-model",
      progress: 0,
      message: "Initializing TensorFlow.js...",
    });

    const tf = await import("@tensorflow/tfjs");
    await tf.ready();

    onProgress({
      step: "loading-model",
      progress: 0.3,
      message: "Loading model weights...",
    });

    const { default: Upscaler } = await import("upscaler");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let model: any;

    // Load the appropriate model based on config
    if (config.model && config.purpose === "upscale") {
      model = await loadEsrganModel(config.model, config.scale);
    } else if (config.model === "maxim-denoise") {
      model = (await import("@upscalerjs/maxim-denoising")).default;
    } else if (config.model === "maxim-deblur") {
      model = (await import("@upscalerjs/maxim-deblurring")).default;
    }

    // Fallback to purpose/scale-based selection
    if (!model) {
      if (config.purpose === "upscale") {
        model = await loadEsrganModel("esrgan-slim", config.scale);
      } else if (config.purpose === "denoise") {
        model = (await import("@upscalerjs/maxim-denoising")).default;
      } else if (config.purpose === "deblur") {
        model = (await import("@upscalerjs/maxim-deblurring")).default;
      }
    }

    onProgress({
      step: "loading-model",
      progress: 1,
      message: "Model loaded",
    });

    // Step 2: Inferencing
    onProgress({
      step: "inferencing",
      progress: 0,
      message: "Processing image...",
    });

    const upscaler = new Upscaler({ model });

    // Use tensor output which is more efficient
    const result = await upscaler.upscale(image, {
      output: "tensor",
      patchSize: config.purpose === "upscale" ? 64 : undefined,
      padding: config.purpose === "upscale" ? 4 : undefined,
      progress: (progress: number) => {
        onProgress({
          step: "inferencing",
          progress,
          message: `Inferencing... ${Math.round(progress * 100)}%`,
        });
      },
    });

    // Step 3: Encoding
    onProgress({
      step: "encoding",
      progress: 0.3,
      message: "Converting result to image...",
    });

    // Convert tensor to canvas and then to blob (reuse tf imported earlier in the function)
    // tf.browser.toPixels expects float32 values in [0, 1] range
    const resultTensor = result as TF.Tensor3D;
    const canvas = document.createElement("canvas");
    
    // Normalize from [0, 255] to [0, 1] range for tf.browser.toPixels
    // Clamp first to handle any out-of-range predictions, then normalize
    // Use try/finally to ensure tensor cleanup even if toPixels() throws.
    const clampedTensor = resultTensor.clipByValue(0, 255);
    const normalizedTensor = clampedTensor.div(255) as TF.Tensor3D;
    try {
      await tf.browser.toPixels(normalizedTensor, canvas);
    } finally {
      normalizedTensor.dispose();
      clampedTensor.dispose();
    }
    
    onProgress({
      step: "encoding",
      progress: 0.6,
      message: "Creating blob...",
    });

    const blob = await canvasToBlobAsync(canvas);

    upscaler.dispose();
    (result as TF.Tensor3D).dispose();

    const objectUrl = URL.createObjectURL(blob);

    onProgress({
      step: "encoding",
      progress: 1,
      message: "Complete",
    });

    return { dataUrl: objectUrl, usedFallback: false };
  } catch (error) {
    console.error("ML processing failed, falling back to canvas:", error);
    const dataUrl = await runCanvasFallback(image, config, onProgress);
    return { dataUrl, usedFallback: true };
  }
}
