"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import { officeHourMatchesQuery } from "./officeHours";
import styles from "./TimeMenu.module.css";

export function TimeMenu({
  id,
  value,
  options,
  labelledBy,
  placeholder,
  formatOption,
  onChange,
}: {
  id: string;
  value: string;
  options: readonly string[];
  labelledBy: string;
  placeholder: string;
  formatOption: (value: string) => string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(value);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const shown = value ? formatOption(value) : "";
  const filtered = useMemo(
    () => options.filter((option) => officeHourMatchesQuery(option, query)),
    [options, query],
  );

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node) || !rootRef.current?.contains(target)) close(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const start = filtered.includes(cursor) ? cursor : filtered[0] ?? "";
    if (start !== cursor) setCursor(start);
    const option = start
      ? rootRef.current?.querySelector<HTMLElement>(`[data-option="${CSS.escape(start)}"]`)
      : null;
    option?.scrollIntoView({ block: "nearest" });
  }, [open, filtered, cursor]);

  function close(focusInput: boolean) {
    setOpen(false);
    setQuery("");
    if (focusInput) inputRef.current?.focus();
  }

  function openMenu() {
    setOpen(true);
    setQuery("");
    setCursor(value && options.includes(value) ? value : options[0] ?? "");
  }

  function choose(next: string) {
    close(true);
    if (next !== value) onChange(next);
  }

  function moveCursor(step: number) {
    if (filtered.length === 0) return;
    const index = Math.max(0, filtered.indexOf(cursor));
    const next = filtered[(index + step + filtered.length) % filtered.length];
    if (!next) return;
    setCursor(next);
  }

  function onInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      moveCursor(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Enter") {
      if (!open) return;
      event.preventDefault();
      if (cursor && filtered.includes(cursor)) choose(cursor);
      else if (filtered.length === 1 && filtered[0]) choose(filtered[0]);
    }
  }

  const activeId = open && cursor ? `${listId}-${cursor}` : undefined;

  return (
    <div ref={rootRef} className={styles.root} data-open={open ? "true" : "false"}>
      <div className={styles.field}>
        <input
          ref={inputRef}
          id={id}
          className={styles.input}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={open ? query : shown}
          aria-labelledby={labelledBy}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          onFocus={() => {
            if (!open) openMenu();
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={onInputKey}
          onBlur={(event) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node) || !rootRef.current?.contains(next)) close(false);
          }}
        />
        <button
          type="button"
          className={styles.toggle}
          tabIndex={-1}
          aria-label={open ? "Hide times" : "Show times"}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (open) close(true);
            else {
              openMenu();
              inputRef.current?.focus();
            }
          }}
        >
          <span className={styles.chevron}>
            <Icon name="chevron-down" size={16} />
          </span>
        </button>
      </div>
      {open ? (
        <ul id={listId} className={styles.menu} role="listbox" aria-labelledby={labelledBy}>
          {filtered.length === 0 ? (
            <li className={styles.empty} role="presentation">
              No matching times
            </li>
          ) : (
            filtered.map((option) => {
              const selected = option === value;
              return (
                <li key={option} role="none">
                  <button
                    type="button"
                    id={`${listId}-${option}`}
                    role="option"
                    data-option={option}
                    className={styles.option}
                    aria-selected={selected}
                    data-current={option === cursor ? "true" : "false"}
                    onMouseEnter={() => setCursor(option)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                  >
                    <span>{formatOption(option)}</span>
                    {selected ? (
                      <span className={styles.check}>
                        <Icon name="check" size={16} />
                      </span>
                    ) : (
                      <span className={styles.check} aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
