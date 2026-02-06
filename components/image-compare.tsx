"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface ImageCompareProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel: string;
  afterLabel: string;
}

export function ImageCompare({
  beforeSrc,
  afterSrc,
  beforeLabel,
  afterLabel,
}: ImageCompareProps) {
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setPosition(pct);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      setIsDragging(true);
      updatePosition(e.clientX);
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [updatePosition],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      updatePosition(e.clientX);
    },
    [isDragging, updatePosition],
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Keyboard support
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      setPosition((p) => Math.max(0, p - 1));
    } else if (e.key === "ArrowRight") {
      setPosition((p) => Math.min(100, p + 1));
    }
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      role="slider"
      aria-label="Image comparison slider"
      aria-valuenow={Math.round(position)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "16 / 10",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        border: "0.5px solid var(--border)",
        cursor: "ew-resize",
        userSelect: "none",
        touchAction: "none",
      }}
    >
      {/* After image (background layer) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={afterSrc}
        alt="After enhancement"
        draggable={false}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          background: "var(--bg-secondary)",
        }}
      />

      {/* Before image (clipped) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          clipPath: `inset(0 ${100 - position}% 0 0)`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={beforeSrc}
          alt="Before enhancement"
          draggable={false}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            background: "var(--bg-secondary)",
          }}
        />
      </div>

      {/* Divider line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${position}%`,
          width: "1px",
          background: "rgba(255, 255, 255, 0.5)",
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
      >
        {/* Handle */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "24px",
            height: "24px",
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.9)",
            border: "1.5px solid rgba(0, 0, 0, 0.15)",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
          }}
        >
          <div
            style={{
              width: "1px",
              height: "8px",
              background: "rgba(0, 0, 0, 0.35)",
              borderRadius: "1px",
            }}
          />
          <div
            style={{
              width: "1px",
              height: "8px",
              background: "rgba(0, 0, 0, 0.35)",
              borderRadius: "1px",
            }}
          />
        </div>
      </div>

      {/* Labels */}
      <div
        style={{
          position: "absolute",
          top: "8px",
          left: "8px",
          padding: "2px 8px",
          background: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(8px)",
          borderRadius: "var(--radius-sm)",
          fontSize: "11px",
          fontFamily: "var(--font-geist-mono)",
          color: "rgba(255, 255, 255, 0.8)",
          pointerEvents: "none",
        }}
      >
        Before &middot; {beforeLabel}
      </div>

      <div
        style={{
          position: "absolute",
          top: "8px",
          right: "8px",
          padding: "2px 8px",
          background: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(8px)",
          borderRadius: "var(--radius-sm)",
          fontSize: "11px",
          fontFamily: "var(--font-geist-mono)",
          color: "rgba(255, 255, 255, 0.8)",
          pointerEvents: "none",
        }}
      >
        After &middot; {afterLabel}
      </div>
    </div>
  );
}
