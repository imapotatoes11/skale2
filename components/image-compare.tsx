"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { MagnifyingGlassPlus } from "@phosphor-icons/react";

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
  const [cursorPos, setCursorPos] = useState({ x: 0.5, y: 0.5 });
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerSize({
          w: entry.contentRect.width,
          h: entry.contentRect.height,
        });
      }
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const updatePosition = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const pctX = Math.max(0, Math.min(100, (x / rect.width) * 100));
      setPosition(pctX);
      setCursorPos({
        x: Math.max(0, Math.min(1, x / rect.width)),
        y: Math.max(0, Math.min(1, y / rect.height)),
      });
    },
    [],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      setIsDragging(true);
      updatePosition(e.clientX, e.clientY);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [updatePosition],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      updatePosition(e.clientX, e.clientY);
    },
    [isDragging, updatePosition],
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      setPosition((p) => Math.max(0, p - 1));
    } else if (e.key === "ArrowRight") {
      setPosition((p) => Math.min(100, p + 1));
    }
  }, []);

  const zoom = 4;
  const previewH = 140;
  const previewHalfW = containerSize.w / 2;

  const tx = previewHalfW / 2 - cursorPos.x * containerSize.w * zoom;
  const ty = previewH / 2 - cursorPos.y * containerSize.h * zoom;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {/* Main comparison slider */}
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

        {/* Crosshair indicator at cursor position */}
        <div
          style={{
            position: "absolute",
            left: `${cursorPos.x * 100}%`,
            top: `${cursorPos.y * 100}%`,
            width: "24px",
            height: "24px",
            border: "1.5px solid rgba(255, 255, 255, 0.6)",
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            opacity: isDragging ? 1 : 0,
            transition: "opacity 150ms ease",
            boxShadow: "0 0 0 1px rgba(0, 0, 0, 0.3)",
          }}
        />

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

      {/* Magnified preview strip */}
      {containerSize.w > 0 && (
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              marginBottom: "6px",
              fontSize: "11px",
              fontWeight: 500,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            <MagnifyingGlassPlus size={11} weight="bold" />
            {zoom}x Magnified
          </div>
          <div
            style={{
              display: "flex",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
              border: "0.5px solid var(--border)",
              height: `${previewH}px`,
              background: "var(--bg-secondary)",
            }}
          >
            {/* Before zoom */}
            <div
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  width: `${containerSize.w}px`,
                  height: `${containerSize.h}px`,
                  transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
                  transformOrigin: "0 0",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beforeSrc}
                  alt="Before magnified"
                  draggable={false}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    background: "var(--bg-secondary)",
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "6px",
                  left: "6px",
                  padding: "2px 6px",
                  background: "rgba(0, 0, 0, 0.6)",
                  backdropFilter: "blur(8px)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "10px",
                  fontFamily: "var(--font-geist-mono)",
                  color: "rgba(255, 255, 255, 0.7)",
                  pointerEvents: "none",
                }}
              >
                Before
              </div>
            </div>

            {/* Divider */}
            <div
              style={{
                width: "1px",
                background: "var(--border)",
                flexShrink: 0,
              }}
            />

            {/* After zoom */}
            <div
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  width: `${containerSize.w}px`,
                  height: `${containerSize.h}px`,
                  transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
                  transformOrigin: "0 0",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={afterSrc}
                  alt="After magnified"
                  draggable={false}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    background: "var(--bg-secondary)",
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "6px",
                  right: "6px",
                  padding: "2px 6px",
                  background: "rgba(0, 0, 0, 0.6)",
                  backdropFilter: "blur(8px)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "10px",
                  fontFamily: "var(--font-geist-mono)",
                  color: "rgba(255, 255, 255, 0.7)",
                  pointerEvents: "none",
                }}
              >
                After
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
