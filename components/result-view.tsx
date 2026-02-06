"use client";

import { useCallback } from "react";
import {
  DownloadSimple,
  ArrowClockwise,
  ArrowLeft,
  Clock,
  ArrowsOut,
  Warning,
} from "@phosphor-icons/react";
import type { SourceImage, ProcessConfig, ProcessResult } from "@/lib/types";
import { ImageCompare } from "./image-compare";

interface ResultViewProps {
  source: SourceImage;
  result: ProcessResult;
  config: ProcessConfig;
  onBack: () => void;
  onReset: () => void;
}

export function ResultView({
  source,
  result,
  config,
  onBack,
  onReset,
}: ResultViewProps) {
  const handleDownload = useCallback(() => {
    const baseName = source.name.replace(/\.[^.]+$/, "");
    const suffix =
      config.purpose === "upscale"
        ? `_${config.scale}x`
        : `_${config.purpose}`;

    // Convert data URL to blob for reliable download
    if (result.url.startsWith("data:")) {
      const parts = result.url.split(",");
      const mime = parts[0].match(/:(.*?);/)?.[1] ?? "image/png";
      const byteString = atob(parts[1]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: mime });
      const blobUrl = URL.createObjectURL(blob);

      const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
      const link = document.createElement("a");
      link.download = `${baseName}${suffix}.${ext}`;
      link.href = blobUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } else {
      const link = document.createElement("a");
      link.download = `${baseName}${suffix}.png`;
      link.href = result.url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [source.name, result.url, config]);

  const processingTime = (result.processingTime / 1000).toFixed(1);

  const buttonBase: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 12px",
    fontSize: "12px",
    fontWeight: 500,
    borderRadius: "var(--radius-sm)",
    cursor: "pointer",
    transition: "all var(--duration) var(--ease)",
  };

  const ghostButton: React.CSSProperties = {
    ...buttonBase,
    color: "var(--text-secondary)",
    background: "transparent",
    border: "0.5px solid var(--border)",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <button
          onClick={onBack}
          type="button"
          style={ghostButton}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "var(--border-hover)";
            e.currentTarget.style.color = "var(--text-primary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--border)";
            e.currentTarget.style.color = "var(--text-secondary)";
          }}
        >
          <ArrowLeft size={12} weight="bold" />
          Back
        </button>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={onReset}
            type="button"
            style={ghostButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--border-hover)";
              e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--border)";
              e.currentTarget.style.color = "var(--text-secondary)";
            }}
          >
            <ArrowClockwise size={12} weight="bold" />
            New
          </button>

          <button
            onClick={handleDownload}
            type="button"
            style={{
              ...buttonBase,
              color: "#fff",
              background: "var(--accent-dim)",
              border: "none",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--accent)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "var(--accent-dim)";
            }}
          >
            <DownloadSimple size={12} weight="bold" />
            Download
          </button>
        </div>
      </div>

      {/* Fallback warning */}
      {result.usedFallback && (
        <div
          style={{
            display: "flex",
            gap: "8px",
            padding: "12px",
            background: "var(--error-bg)",
            borderRadius: "var(--radius-md)",
            border: "0.5px solid rgba(248, 113, 113, 0.15)",
          }}
        >
          <Warning
            size={14}
            weight="fill"
            style={{
              color: "var(--warning)",
              flexShrink: 0,
              marginTop: "1px",
            }}
          />
          <p
            style={{
              fontSize: "12px",
              color: "var(--text-secondary)",
              lineHeight: "1.5",
            }}
          >
            AI processing was unavailable. Result was generated using canvas
            fallback (lower quality).
          </p>
        </div>
      )}

      {/* Comparison slider */}
      <ImageCompare
        beforeSrc={source.url}
        afterSrc={result.url}
        beforeLabel={`${source.width}\u00d7${source.height}`}
        afterLabel={`${result.width}\u00d7${result.height}`}
      />

      {/* Stats */}
      <div
        style={{
          display: "flex",
          gap: "16px",
          padding: "12px 16px",
          background: "var(--bg-secondary)",
          borderRadius: "var(--radius-md)",
          border: "0.5px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Clock
            size={12}
            weight="regular"
            style={{ color: "var(--text-muted)" }}
          />
          <span
            style={{
              fontSize: "12px",
              fontFamily: "var(--font-geist-mono)",
              color: "var(--text-secondary)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {processingTime}s
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <ArrowsOut
            size={12}
            weight="regular"
            style={{ color: "var(--text-muted)" }}
          />
          <span
            style={{
              fontSize: "12px",
              fontFamily: "var(--font-geist-mono)",
              color: "var(--text-secondary)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {source.width}&times;{source.height} &rarr; {result.width}&times;
            {result.height}
          </span>
        </div>
      </div>
    </div>
  );
}
