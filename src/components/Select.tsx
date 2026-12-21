import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import './select.css';

export type SelectOption<T extends string | number> = {
  value: T;
  label: string;
};

type SelectProps<T extends string | number> = {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  placement?: 'down' | 'up';
  align?: 'left' | 'right';
  mono?: boolean;
  className?: string;
};

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  placement = 'down',
  align = 'left',
  mono = false,
  className = '',
}: SelectProps<T>) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex);

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onBlur = () => setOpen(false);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [open, selectedIndex]);

  const commit = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex(selectedIndex);
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex((i) => (i + 1) % options.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex((i) => (i - 1 + options.length) % options.length);
        break;
      case 'Home':
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex(options.length - 1);
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        e.preventDefault();
        e.stopPropagation();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        e.stopPropagation();
        commit(activeIndex);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  const activeOption = options[selectedIndex];
  const listboxId = `${id}-listbox`;

  return (
    <div
      ref={rootRef}
      className={`pm-select${open ? ' is-open' : ''}${mono ? ' is-mono' : ''} is-${placement} align-${align}${className ? ` ${className}` : ''}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className="pm-select__trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open ? `${id}-opt-${activeIndex}` : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onKeyDown}
      >
        <span className="pm-select__value">{activeOption?.label}</span>
        <ChevronDown className="pm-select__chevron" size={14} strokeWidth={1.7} aria-hidden="true" />
      </button>

      {open && (
        <ul id={listboxId} role="listbox" aria-label={ariaLabel} className="pm-select__menu">
          {options.map((option, i) => {
            const selected = option.value === value;
            const active = i === activeIndex;
            return (
              <li
                key={option.value}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={selected}
                className={`pm-select__option${selected ? ' is-selected' : ''}${active ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commit(i);
                }}
              >
                <span className="pm-select__option-label">{option.label}</span>
                {selected && <Check className="pm-select__check" size={13} strokeWidth={2.2} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
