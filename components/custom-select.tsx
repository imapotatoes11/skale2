"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

interface Option {
  value: string;
  label: string;
  description?: string;
}

interface CustomSelectProps {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}

export function CustomSelect({
  label,
  options,
  value,
  onChange,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = useCallback(
    (optionValue: string) => {
      onChange(optionValue);
      setIsOpen(false);
    },
    [onChange],
  );

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <label
        style={{
          display: "block",
          fontSize: "11px",
          fontWeight: 500,
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "6px",
        }}
      >
        {label}
      </label>

      <button
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        style={{
          width: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "space-between",
          whiteSpace: "nowrap",
          padding: "8px 12px",
          fontSize: "13px",
          color: "var(--text-primary)",
          background: "var(--bg-elevated)",
          border: `0.5px solid ${isOpen ? "var(--border-hover)" : "var(--border)"}`,
          borderRadius: "var(--radius-md)",
          cursor: "pointer",
          transition: "border-color var(--duration) var(--ease)",
        }}
      >
        <span>{selected?.label ?? "Select..."}</span>
        <CaretDown
          size={12}
          weight="bold"
          style={{
            color: "var(--text-muted)",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--duration) var(--ease)",
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: "4px",
            background: "var(--bg-elevated)",
            border: "0.5px solid var(--border)",
            borderRadius: "var(--radius-md)",
            overflow: "hidden",
            zIndex: 50,
          }}
        >
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSelect(option.value)}
              type="button"
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                fontSize: "13px",
                color:
                  option.value === value
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                transition: "background var(--duration) var(--ease)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--bg-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              <div style={{ textAlign: "left" }}>
                <div>{option.label}</div>
                {option.description && (
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginTop: "2px",
                    }}
                  >
                    {option.description}
                  </div>
                )}
              </div>
              {option.value === value && (
                <Check
                  size={12}
                  weight="bold"
                  style={{ color: "var(--accent)", flexShrink: 0 }}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
