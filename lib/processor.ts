import type { ProcessConfig, ProcessingState } from "./types";

type ProgressCallback = (state: ProcessingState) => void;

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

function canvasScale(
  image: HTMLImageElement,
  scale: number,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth * scale;
  canvas.height = image.naturalHeight * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

function canvasDenoise(image: HTMLImageElement): string {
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

  return canvas.toDataURL("image/png");
}

function canvasDeblur(image: HTMLImageElement): string {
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

  return canvas.toDataURL("image/png");
}

function runCanvasFallback(
  image: HTMLImageElement,
  config: ProcessConfig,
  onProgress: ProgressCallback,
): string {
  onProgress({
    step: "encoding",
    progress: 0.5,
    message: "Using canvas fallback...",
  });

  let dataUrl: string;
  if (config.purpose === "upscale") {
    dataUrl = canvasScale(image, config.scale);
  } else if (config.purpose === "denoise") {
    dataUrl = canvasDenoise(image);
  } else {
    dataUrl = canvasDeblur(image);
  }

  onProgress({
    step: "encoding",
    progress: 1,
    message: "Complete (canvas fallback)",
  });

  return dataUrl;
}

export async function processImage(
  image: HTMLImageElement,
  config: ProcessConfig,
  onProgress: ProgressCallback,
): Promise<{ dataUrl: string; usedFallback: boolean }> {
  // Check WebGL
  if (!isWebGLAvailable()) {
    const dataUrl = runCanvasFallback(image, config, onProgress);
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

    if (config.purpose === "upscale") {
      if (config.scale === 4) {
        model = (await import("@upscalerjs/esrgan-slim/4x")).default;
      } else if (config.scale === 8) {
        model = (await import("@upscalerjs/esrgan-slim/8x")).default;
      } else {
        model = (await import("@upscalerjs/esrgan-slim/2x")).default;
      }
    } else if (config.purpose === "denoise") {
      model = (await import("@upscalerjs/maxim-denoising")).default;
    } else if (config.purpose === "deblur") {
      model = (await import("@upscalerjs/maxim-deblurring")).default;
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

    const result = await upscaler.upscale(image, {
      output: "base64",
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
      progress: 0.5,
      message: "Encoding result...",
    });

    upscaler.dispose();

    onProgress({
      step: "encoding",
      progress: 1,
      message: "Complete",
    });

    return { dataUrl: result as string, usedFallback: false };
  } catch (error) {
    console.error("ML processing failed, falling back to canvas:", error);
    const dataUrl = runCanvasFallback(image, config, onProgress);
    return { dataUrl, usedFallback: true };
  }
}
