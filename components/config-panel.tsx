"use client";

import { useMemo, useCallback } from "react";
import { ArrowRight, ArrowClockwise, Info } from "@phosphor-icons/react";
import type { SourceImage, ProcessConfig, Purpose } from "@/lib/types";
import { CustomSelect } from "./custom-select";

interface ConfigPanelProps {
  image: SourceImage;
  config: ProcessConfig;
  onConfigChange: (config: ProcessConfig) => void;
  onProcess: () => void;
  onReset: () => void;
}

const PURPOSE_OPTIONS = [
  {
    value: "upscale",
    label: "Upscale",
    description: "Increase resolution with AI super-resolution",
  },
  {
    value: "denoise",
    label: "Denoise",
    description: "Remove noise and grain from images",
  },
  {
    value: "deblur",
    label: "Deblur",
    description: "Sharpen and restore blurry images",
  },
];

const MODEL_OPTIONS: Record<
  Purpose,
  { value: string; label: string; description: string }[]
> = {
  upscale: [
    {
      value: "esrgan-slim",
      label: "ESRGAN Slim",
      description: "Fast, lightweight super-resolution",
    },
    {
      value: "esrgan-medium",
      label: "ESRGAN Medium",
      description: "Balanced speed and quality",
    },
    {
      value: "esrgan-thick",
      label: "ESRGAN Thick",
      description: "Maximum quality, slower inference",
    },
  ],
  denoise: [
    {
      value: "maxim-denoise",
      label: "MAXIM",
      description: "State-of-the-art denoising model",
    },
  ],
  deblur: [
    {
      value: "maxim-deblur",
      label: "MAXIM",
      description: "State-of-the-art deblurring model",
    },
  ],
};

const SCALE_OPTIONS = [
  { value: "2", label: "2\u00d7", description: "Double resolution" },
  { value: "3", label: "3\u00d7", description: "Triple resolution" },
  { value: "4", label: "4\u00d7", description: "Quadruple resolution" },
  { value: "8", label: "8\u00d7", description: "8\u00d7 resolution (heavy)" },
];

export function ConfigPanel({
  image,
  config,
  onConfigChange,
  onProcess,
  onReset,
}: ConfigPanelProps) {
  const modelOptions = useMemo(
    () => MODEL_OPTIONS[config.purpose],
    [config.purpose],
  );

  const handlePurposeChange = useCallback(
    (value: string) => {
      const purpose = value as Purpose;
      const models = MODEL_OPTIONS[purpose];
      onConfigChange({
        ...config,
        purpose,
        model: models[0].value,
        scale: purpose === "upscale" ? config.scale : 1,
      });
    },
    [config, onConfigChange],
  );

  const handleModelChange = useCallback(
    (value: string) => {
      onConfigChange({ ...config, model: value });
    },
    [config, onConfigChange],
  );

  const handleScaleChange = useCallback(
    (value: string) => {
      const parsedScale = parseInt(value, 10);
      onConfigChange({
        ...config,
        scale: Number.isNaN(parsedScale) ? config.scale : parsedScale,
      });
    },
    [config, onConfigChange],
  );

  const outputWidth =
    config.purpose === "upscale" ? image.width * config.scale : image.width;
  const outputHeight =
    config.purpose === "upscale" ? image.height * config.scale : image.height;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Image preview + info */}
      <div
        style={{
          display: "flex",
          gap: "16px",
          padding: "16px",
          background: "var(--bg-secondary)",
          borderRadius: "var(--radius-lg)",
          border: "0.5px solid var(--border)",
        }}
      >
        <div
          style={{
            width: "80px",
            height: "80px",
            borderRadius: "var(--radius-md)",
            overflow: "hidden",
            flexShrink: 0,
            border: "0.5px solid var(--border)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={image.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              fontSize: "13px",
              fontWeight: 500,
              color: "var(--text-primary)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {image.name}
          </p>
          <p
            style={{
              fontSize: "12px",
              fontFamily: "var(--font-geist-mono)",
              color: "var(--text-muted)",
              marginTop: "4px",
            }}
          >
            {image.width} &times; {image.height}px
          </p>
          {config.purpose === "upscale" && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                marginTop: "8px",
                fontSize: "11px",
                fontFamily: "var(--font-geist-mono)",
                color: "var(--accent)",
                background: "var(--accent-bg)",
                padding: "2px 8px",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <ArrowRight size={10} weight="bold" />
              {outputWidth} &times; {outputHeight}px
            </div>
          )}
        </div>
        <button
          onClick={onReset}
          type="button"
          style={{
            alignSelf: "flex-start",
            padding: "6px",
            background: "transparent",
            border: "0.5px solid var(--border)",
            borderRadius: "var(--radius-sm)",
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
          title="Remove image"
        >
          <ArrowClockwise size={14} weight="bold" />
        </button>
      </div>

      {/* Configuration selects */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <CustomSelect
          label="Purpose"
          options={PURPOSE_OPTIONS}
          value={config.purpose}
          onChange={handlePurposeChange}
        />

        <CustomSelect
          label="Model"
          options={modelOptions}
          value={config.model}
          onChange={handleModelChange}
        />

        {config.purpose === "upscale" && (
          <CustomSelect
            label="Scale"
            options={SCALE_OPTIONS}
            value={String(config.scale)}
            onChange={handleScaleChange}
          />
        )}
      </div>

      {/* Info notice */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          padding: "12px",
          background: "var(--accent-bg)",
          borderRadius: "var(--radius-md)",
          border: "0.5px solid rgba(99, 102, 241, 0.15)",
        }}
      >
        <Info
          size={14}
          weight="fill"
          style={{
            color: "var(--accent)",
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
          Processing runs entirely in your browser. Model weights are downloaded
          on first use and cached for subsequent runs.
        </p>
      </div>

      {/* Process button */}
      <button
        onClick={onProcess}
        type="button"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          padding: "10px 16px",
          fontSize: "13px",
          fontWeight: 500,
          color: "#fff",
          background: "var(--accent-dim)",
          border: "none",
          borderRadius: "var(--radius-md)",
          cursor: "pointer",
          transition: "background var(--duration) var(--ease)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--accent)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "var(--accent-dim)";
        }}
      >
        Enhance Image
        <ArrowRight size={14} weight="bold" />
      </button>
    </div>
  );
}
