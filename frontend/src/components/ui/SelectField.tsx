"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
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
  const [menuSpacer, setMenuSpacer] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setMenuSpacer(0);
      return;
    }

    let settleFrame = 0;
    const measureFrame = requestAnimationFrame(() => {
      const menu = listRef.current;
      if (!menu) return;

      let scrollContainer: HTMLElement | null = null;
      let ancestor = rootRef.current?.parentElement;
      while (ancestor) {
        const overflowY = window.getComputedStyle(ancestor).overflowY;
        if (overflowY === "auto" || overflowY === "scroll") {
          scrollContainer = ancestor;
          break;
        }
        ancestor = ancestor.parentElement;
      }

      const getOverflow = () => {
        const bottom = menu.getBoundingClientRect().bottom;
        const boundary =
          scrollContainer?.getBoundingClientRect().bottom ?? window.innerHeight;
        return bottom + 12 - boundary;
      };

      const initialOverflow = getOverflow();
      if (initialOverflow <= 0) return;

      setMenuSpacer(initialOverflow + 4);
      settleFrame = requestAnimationFrame(() => {
        const remainingOverflow = getOverflow();
        if (remainingOverflow <= 0) return;

        if (scrollContainer) {
          const maxScroll =
            scrollContainer.scrollHeight - scrollContainer.clientHeight;
          scrollContainer.scrollTop = Math.min(
            maxScroll,
            scrollContainer.scrollTop + remainingOverflow,
          );
        } else {
          window.scrollBy(0, remainingOverflow);
        }
      });
    });

    return () => {
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(settleFrame);
    };
  }, [open]);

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
      className={`relative w-full ${className}`.trim()}
      ref={rootRef}
      style={{ paddingBottom: open ? menuSpacer : 0 }}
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
      {open && (
        <div
          className="absolute z-50 mt-2 flex max-h-64 w-full flex-col gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5"
          id={`${id}-options`}
          ref={listRef}
          role="listbox"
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
        </div>
      )}
    </div>
  );
}
