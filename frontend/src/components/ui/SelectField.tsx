"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

type Props = {
  id: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
};

export default function SelectField({
  id,
  value,
  options,
  onChange,
  placeholder = "Pilih…",
  disabled = false,
  required = false,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const dialog = rootRef.current?.closest("dialog") as HTMLElement | null;
    const target = dialog ?? document.body;
    setPortalTarget(target);

    const rect = trigger.getBoundingClientRect();
    const containerRect = dialog ? dialog.getBoundingClientRect() : null;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placeAbove = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(256, Math.max(120, placeAbove ? spaceAbove : spaceBelow));

    const left = containerRect ? rect.left - containerRect.left : rect.left;
    const top = containerRect
      ? rect.bottom + 8 - containerRect.top
      : rect.bottom + 8;
    const bottom = containerRect
      ? containerRect.bottom - rect.top + 8
      : window.innerHeight - rect.top + 8;

    setMenuPosition({
      left,
      width: rect.width,
      maxHeight,
      ...(placeAbove ? { bottom } : { top }),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !listRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setMenuPosition(null);
      return;
    }

    updateMenuPosition();
    const handleReposition = () => updateMenuPosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updateMenuPosition]);

  function focusOption(index: number) {
    const enabled = options
      .map((option, optionIndex) => (option.disabled ? -1 : optionIndex))
      .filter((optionIndex) => optionIndex >= 0);
    if (!enabled.length) return;
    const direction = index >= activeIndex ? 1 : -1;
    let nextIndex =
      ((index % options.length) + options.length) % options.length;
    while (options[nextIndex]?.disabled)
      nextIndex = (nextIndex + direction + options.length) % options.length;
    setActiveIndex(nextIndex);
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLButtonElement>(`[data-option-index="${nextIndex}"]`)
        ?.focus(),
    );
  }

  function openList(direction = 1) {
    const selectedIndex = options.findIndex(
      (option) => option.value === value && !option.disabled,
    );
    const firstEnabled = options.findIndex((option) => !option.disabled);
    const lastEnabled = options
      .map((option) => !option.disabled)
      .lastIndexOf(true);
    const startIndex =
      selectedIndex >= 0
        ? selectedIndex
        : direction > 0
          ? firstEnabled
          : lastEnabled;
    if (startIndex < 0) return;
    setActiveIndex(startIndex);
    setOpen(true);
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLButtonElement>(
          `[data-option-index="${startIndex}"]`,
        )
        ?.focus(),
    );
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openList(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open ? setOpen(false) : openList();
    } else if (event.key === "Escape" && open) {
      setOpen(false);
    }
  }

  function onOptionKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(index + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusOption(
        event.key === "Home"
          ? options.findIndex((option) => !option.disabled)
          : options.map((option) => !option.disabled).lastIndexOf(true),
      );
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <div
      className={`relative w-full text-sm font-normal ${className}`.trim()}
      ref={rootRef}
    >
      <button
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        aria-controls={`${id}-options`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-required={required}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-4 text-left text-sm text-slate-800 shadow-sm transition hover:border-teal-300 hover:bg-teal-50/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
        disabled={disabled}
        id={id}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onTriggerKeyDown}
        ref={triggerRef}
        role="combobox"
        type="button"
      >
        <span className={selected ? "truncate" : "truncate text-slate-500"}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-teal-800 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open &&
        menuPosition &&
        portalTarget &&
        createPortal(
          <div
            className="fixed z-[100] flex flex-col gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 text-sm shadow-xl ring-1 ring-slate-900/5"
            id={`${id}-options`}
            ref={listRef}
            role="listbox"
            style={{
              top: menuPosition.top,
              bottom: menuPosition.bottom,
              left: menuPosition.left,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
            }}
            aria-labelledby={id}
          >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = activeIndex === index;
            return (
              <button
                aria-selected={isSelected}
                className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition focus:outline-none ${isSelected ? "bg-teal-50 font-semibold text-teal-900" : "text-slate-700 hover:bg-slate-50"} ${isActive ? "ring-2 ring-inset ring-teal-300" : ""} disabled:cursor-not-allowed disabled:opacity-50`}
                data-option-index={index}
                disabled={option.disabled}
                id={`${id}-option-${index}`}
                key={`${option.value}-${index}`}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                onFocus={() => setActiveIndex(index)}
                onKeyDown={(event) => onOptionKeyDown(event, index)}
                role="option"
                tabIndex={-1}
                type="button"
              >
                <span className="min-w-0 truncate">{option.label}</span>
                {isSelected && (
                  <Check
                    aria-hidden="true"
                    className="size-4 shrink-0 text-teal-700"
                  />
                )}
              </button>
            );
          })}
          </div>,
          portalTarget,
        )}
    </div>
  );
}
