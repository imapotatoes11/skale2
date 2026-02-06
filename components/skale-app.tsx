"use client";

import { useState, useCallback, useRef } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "@phosphor-icons/react";
import type {
  AppState,
  SourceImage,
  ProcessConfig,
  ProcessResult,
  ProcessingState,
} from "@/lib/types";
import { isHeicFile, convertHeicToJpeg } from "@/lib/heic-utils";
import { UploadZone } from "./upload-zone";
import { ConfigPanel } from "./config-panel";
import { ProcessingView } from "./processing-view";
import { ResultView } from "./result-view";

export function SkaleApp() {
  const { theme, setTheme } = useTheme();
  const [appState, setAppState] = useState<AppState>("idle");
  const [sourceImage, setSourceImage] = useState<SourceImage | null>(null);
  const [config, setConfig] = useState<ProcessConfig>({
    purpose: "upscale",
    model: "esrgan-slim",
    scale: 2,
  });
  const [processingState, setProcessingState] = useState<ProcessingState>({
    step: "loading-model",
    progress: 0,
    message: "",
  });
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const loadImageFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSourceImage({
        file,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
        name: file.name,
      });
      imageRef.current = img;
      setAppState("uploaded");
      setError(null);
    };
    img.onerror = () => {
      setError("Failed to load image. Please try a different file.");
      setAppState("idle");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, []);

  const handleUpload = useCallback(
    async (file: File) => {
      if (isHeicFile(file)) {
        setAppState("converting");
        setError(null);
        try {
          const converted = await convertHeicToJpeg(file);
          loadImageFile(converted);
        } catch {
          setError("Failed to convert HEIC file. Please try a different image.");
          setAppState("idle");
        }
      } else {
        loadImageFile(file);
      }
    },
    [loadImageFile],
  );

  const handleProcess = useCallback(async () => {
    if (!imageRef.current) return;

    setAppState("processing");
    setError(null);
    setProcessingState({
      step: "loading-model",
      progress: 0,
      message: "Starting...",
    });

    const startTime = performance.now();

    try {
      // Dynamic import to avoid loading processor code at page load
      const { processImage } = await import("@/lib/processor");

      const { dataUrl, usedFallback } = await processImage(
        imageRef.current,
        config,
        setProcessingState,
      );

      // Get result dimensions
      const resultImg = new window.Image();
      await new Promise<void>((resolve, reject) => {
        resultImg.onload = () => resolve();
        resultImg.onerror = () => reject(new Error("Failed to decode result"));
        resultImg.src = dataUrl;
      });

      setResult({
        url: dataUrl,
        width: resultImg.naturalWidth,
        height: resultImg.naturalHeight,
        processingTime: performance.now() - startTime,
        usedFallback,
      });
      setAppState("complete");
    } catch (err) {
      console.error("Processing error:", err);
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred",
      );
      setAppState("error");
    }
  }, [config]);

  const handleReset = useCallback(() => {
    if (sourceImage?.url) {
      URL.revokeObjectURL(sourceImage.url);
    }
    setSourceImage(null);
    setResult(null);
    setError(null);
    setAppState("idle");
    imageRef.current = null;
  }, [sourceImage]);

  const handleBack = useCallback(() => {
    setResult(null);
    setAppState("uploaded");
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-primary)",
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: "0.5px solid var(--border)",
          padding: "12px 24px",
        }}
      >
        <div
          style={{
            maxWidth: "672px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "8px" }}
          >
            <h1
              style={{
                fontSize: "14px",
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: "var(--text-primary)",
              }}
            >
              Skale
            </h1>
            <span
              style={{
                fontSize: "11px",
                fontFamily: "var(--font-geist-mono)",
                color: "var(--text-muted)",
                background: "var(--bg-tertiary)",
                padding: "2px 8px",
                borderRadius: "var(--radius-sm)",
                border: "0.5px solid var(--border)",
              }}
            >
              v2.0
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
              }}
            >
              Local-first image enhancement
            </span>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              type="button"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "28px",
                height: "28px",
                borderRadius: "var(--radius-sm)",
                background: "transparent",
                border: "0.5px solid var(--border)",
                cursor: "pointer",
                color: "var(--text-muted)",
                transition: "all var(--duration) var(--ease)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--border-hover)";
                e.currentTarget.style.color = "var(--text-primary)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.color = "var(--text-muted)";
              }}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={14} weight="bold" /> : <Moon size={14} weight="bold" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 24px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "672px" }}>
          {(appState === "idle" || appState === "error") && (
            <>
              <UploadZone onUpload={handleUpload} />
              {error && (
                <p
                  style={{
                    marginTop: "12px",
                    fontSize: "12px",
                    color: "var(--error)",
                    textAlign: "center",
                  }}
                >
                  {error}
                </p>
              )}
            </>
          )}

          {appState === "converting" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
                padding: "48px 24px",
              }}
            >
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--accent-bg)",
                  border: "0.5px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    width: "14px",
                    height: "14px",
                    border: "1.5px solid var(--accent)",
                    borderTopColor: "transparent",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                  }}
                />
              </div>
              <p
                style={{
                  fontSize: "13px",
                  fontWeight: 500,
                  color: "var(--text-primary)",
                }}
              >
                Converting HEIC to JPEG
              </p>
              <p
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                This may take a moment for large photos
              </p>
            </div>
          )}

          {appState === "uploaded" && sourceImage && (
            <ConfigPanel
              image={sourceImage}
              config={config}
              onConfigChange={setConfig}
              onProcess={handleProcess}
              onReset={handleReset}
            />
          )}

          {appState === "processing" && (
            <ProcessingView
              state={processingState}
              imageName={sourceImage?.name ?? ""}
            />
          )}

          {appState === "complete" && sourceImage && result && (
            <ResultView
              source={sourceImage}
              result={result}
              config={config}
              onBack={handleBack}
              onReset={handleReset}
            />
          )}
        </div>
      </main>
    </div>
  );
}
