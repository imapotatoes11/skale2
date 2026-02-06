"use client";

import { useState, useCallback, useRef } from "react";
import { ImageSquare } from "@phosphor-icons/react";
import { isHeicFile } from "@/lib/heic-utils";

interface UploadZoneProps {
  onUpload: (file: File) => void;
}

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
];

export function UploadZone({ onUpload }: UploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (ACCEPTED_TYPES.includes(file.type) || isHeicFile(file)) {
        onUpload(file);
      }
    },
    [onUpload],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  return (
    <div
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      style={{
        border: `1px dashed ${isDragOver ? "var(--accent)" : "var(--border-hover)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "48px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "16px",
        cursor: "pointer",
        transition: "all var(--duration) var(--ease)",
        background: isDragOver ? "var(--accent-bg)" : "transparent",
      }}
    >
      <div
        style={{
          width: "40px",
          height: "40px",
          borderRadius: "var(--radius-md)",
          background: "var(--bg-tertiary)",
          border: "0.5px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ImageSquare
          size={18}
          weight="regular"
          style={{ color: "var(--text-muted)" }}
        />
      </div>

      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontSize: "13px",
            color: "var(--text-primary)",
            fontWeight: 500,
          }}
        >
          Drop an image here, or click to browse
        </p>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginTop: "4px",
          }}
        >
          PNG, JPEG, WebP, or HEIC
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={[...ACCEPTED_TYPES, ".heic", ".heif"].join(",")}
        onChange={handleChange}
        style={{ display: "none" }}
      />
    </div>
  );
}
