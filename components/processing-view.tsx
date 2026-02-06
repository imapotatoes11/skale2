"use client";

import type { ProcessingState, ProcessingStep } from "@/lib/types";
import { CircleNotch, Brain, Lightning } from "@phosphor-icons/react";

interface ProcessingViewProps {
  state: ProcessingState;
  imageName: string;
}

const STEPS: {
  key: ProcessingStep;
  label: string;
  icon: typeof CircleNotch;
}[] = [
  { key: "loading-model", label: "Loading Model", icon: CircleNotch },
  { key: "inferencing", label: "Inferencing", icon: Brain },
  { key: "encoding", label: "Encoding", icon: Lightning },
];

function getStepIndex(step: ProcessingStep): number {
  return STEPS.findIndex((s) => s.key === step);
}

export function ProcessingView({ state, imageName }: ProcessingViewProps) {
  const currentIndex = getStepIndex(state.step);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "32px",
        alignItems: "center",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "var(--text-primary)",
          }}
        >
          Processing
        </p>
        <p
          style={{
            fontSize: "12px",
            fontFamily: "var(--font-geist-mono)",
            color: "var(--text-muted)",
            marginTop: "4px",
          }}
        >
          {imageName}
        </p>
      </div>

      {/* Steps */}
      <div
        style={{
          width: "100%",
          maxWidth: "400px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {STEPS.map((step, index) => {
          const isActive = index === currentIndex;
          const isComplete = index < currentIndex;
          const isPending = index > currentIndex;
          const Icon = step.icon;

          return (
            <div
              key={step.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                background: isActive ? "var(--bg-secondary)" : "transparent",
                borderRadius: "var(--radius-md)",
                border: isActive
                  ? "0.5px solid var(--border)"
                  : "0.5px solid transparent",
                transition: "all var(--duration) var(--ease)",
              }}
            >
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "var(--radius-sm)",
                  background: isActive
                    ? "var(--accent-bg)"
                    : isComplete
                      ? "var(--success-bg)"
                      : "var(--bg-tertiary)",
                  border: "0.5px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon
                  size={14}
                  weight={isActive ? "fill" : "regular"}
                  style={{
                    color: isActive
                      ? "var(--accent)"
                      : isComplete
                        ? "var(--success)"
                        : "var(--text-faint)",
                    animation: isActive ? "spin 1s linear infinite" : "none",
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: isPending
                      ? "var(--text-faint)"
                      : "var(--text-primary)",
                  }}
                >
                  {step.label}
                </p>
                {isActive && (
                  <p
                    style={{
                      fontSize: "11px",
                      fontFamily: "var(--font-geist-mono)",
                      color: "var(--text-muted)",
                      marginTop: "2px",
                    }}
                  >
                    {state.message}
                  </p>
                )}
              </div>

              {isActive && (
                <span
                  style={{
                    fontSize: "11px",
                    fontFamily: "var(--font-geist-mono)",
                    color: "var(--accent)",
                  }}
                >
                  {Math.round(state.progress * 100)}%
                </span>
              )}

              {isComplete && (
                <span
                  style={{
                    fontSize: "11px",
                    fontFamily: "var(--font-geist-mono)",
                    color: "var(--success)",
                  }}
                >
                  done
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Overall progress bar */}
      <div style={{ width: "100%", maxWidth: "400px" }}>
        <div
          style={{
            height: "2px",
            background: "var(--bg-tertiary)",
            borderRadius: "1px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              background: "var(--accent)",
              borderRadius: "1px",
              transition: "width 200ms var(--ease)",
              width: `${((currentIndex + state.progress) / STEPS.length) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
