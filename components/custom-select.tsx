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
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const selectedIndex = options.findIndex((o) => o.value === value);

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

  // Focus listbox when opening
  useEffect(() => {
    if (isOpen) {
      // Focus the listbox so keyboard events work immediately
      listboxRef.current?.focus();
    }
  }, [isOpen]);

  const openDropdown = useCallback(() => {
    setIsOpen(true);
    setFocusedIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [selectedIndex]);

  const handleSelect = useCallback(
    (optionValue: string) => {
      onChange(optionValue);
      setIsOpen(false);
      triggerRef.current?.focus();
    },
    [onChange],
  );

  const handleTriggerKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "Enter":
        case " ":
        case "ArrowDown":
          e.preventDefault();
          openDropdown();
          break;
        case "ArrowUp":
          e.preventDefault();
          openDropdown();
          break;
      }
    },
    [openDropdown],
  );

  const handleListboxKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setFocusedIndex((prev) => Math.min(prev + 1, options.length - 1));
          break;
        case "ArrowUp":
          e.preventDefault();
          setFocusedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          if (focusedIndex >= 0) {
            handleSelect(options[focusedIndex].value);
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          triggerRef.current?.focus();
          break;
        case "Home":
          e.preventDefault();
          setFocusedIndex(0);
          break;
        case "End":
          e.preventDefault();
          setFocusedIndex(options.length - 1);
          break;
      }
    },
    [focusedIndex, options, handleSelect],
  );

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <label
        id={`${label}-label`}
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
        ref={triggerRef}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            openDropdown();
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${label}-label`}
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
          ref={listboxRef}
          role="listbox"
          aria-labelledby={`${label}-label`}
          aria-activedescendant={
            focusedIndex >= 0 ? `option-${options[focusedIndex].value}` : undefined
          }
          tabIndex={-1}
          onKeyDown={handleListboxKeyDown}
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
          {options.map((option, index) => (
            <div
              key={option.value}
              id={`option-${option.value}`}
              role="option"
              aria-selected={option.value === value}
              onClick={() => handleSelect(option.value)}
              onMouseEnter={() => setFocusedIndex(index)}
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
                background:
                  focusedIndex === index ? "var(--bg-hover)" : "transparent",
                cursor: "pointer",
                transition: "background var(--duration) var(--ease)",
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
