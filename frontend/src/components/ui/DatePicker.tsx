import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  minDate?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  variant?: 'box' | 'underline';
  locale?: string;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  ariaLabel,
  minDate,
  disabled = false,
  clearable = true,
  className = '',
  size = 'md',
  variant = 'box',
  locale = 'en',
}: DatePickerProps) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const initialDate = selectedDate ?? new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      );
    } catch {
      return `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    }
  }, [locale, viewYear, viewMonth]);

  const formattedValue = useMemo(() => {
    if (!selectedDate) return '';
    try {
      return new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(selectedDate);
    } catch {
      return value;
    }
  }, [locale, selectedDate, value]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const heightClass = size === 'sm' ? 'h-9 min-h-9 text-[13px]' : 'h-10 min-h-10 text-[13px]';
  const wrapperClass =
    variant === 'underline'
      ? `flex w-full items-center justify-between gap-2 rounded-none border-0 border-b-[1.5px] bg-transparent px-0 text-[#172033] transition-colors ${heightClass} ${
          open ? 'border-b-[#0e0f12]' : 'border-b-[#cbd5e1] hover:border-b-[#64748b]'
        } ${disabled ? 'opacity-55 cursor-not-allowed' : ''}`
      : `flex w-full items-center justify-between gap-2 rounded-xl border border-[#cbd5e1] bg-white px-3 text-[#172033] transition-colors hover:border-[#94a3b8] ${heightClass} ${
          open ? 'border-[#16284d] ring-2 ring-[#16284d]/10' : ''
        } ${disabled ? 'opacity-55 cursor-not-allowed' : ''}`;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <div className={wrapperClass}>
        <button
          id={controlId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-2 text-start focus-visible:outline-none cursor-pointer disabled:cursor-not-allowed"
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-ink/40" aria-hidden="true" />
          <span className={`truncate ${formattedValue ? 'text-[#172033]' : 'text-[#98a2b3]'}`}>
            {formattedValue || placeholder}
          </span>
        </button>

        {clearable && value && !disabled ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            aria-label="Clear date"
            className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-ink/40 hover:bg-black/[0.05] hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          role="dialog"
          aria-label={ariaLabel || 'Calendar'}
          className="absolute start-0 top-[calc(100%+6px)] z-50 w-72 rounded-2xl border border-black/10 bg-white p-3.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)]"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="grid h-7 w-7 place-items-center rounded-full text-ink/65 hover:bg-[#f1f5f9] hover:text-ink cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-semibold text-ink">{monthLabel}</span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="grid h-7 w-7 place-items-center rounded-full text-ink/65 hover:bg-[#f1f5f9] hover:text-ink cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-semibold text-ink/45">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              const isDisabled = Boolean(minDate && cell.iso < minDate);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cell.iso!);
                    setOpen(false);
                  }}
                  className={`grid h-8 w-full place-items-center rounded-lg text-xs font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${
                    isSelected
                      ? 'bg-[#0e0f12] font-semibold text-white'
                      : isToday
                        ? 'bg-[#eef5ff] font-semibold text-[#16284d] hover:bg-[#dcebff]'
                        : 'text-ink hover:bg-[#f1f5f9]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2.5 text-xs">
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="font-medium text-[#16284d] hover:underline cursor-pointer"
            >
              Today
            </button>
            {clearable && value ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="font-medium text-ink/55 hover:text-ink cursor-pointer"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
