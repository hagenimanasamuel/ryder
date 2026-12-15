import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  keywords?: string;
}

interface SelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  variant?: 'box' | 'underline';
  searchable?: boolean;
  searchPlaceholder?: string;
}

export function Select({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  icon,
  disabled = false,
  className = '',
  size = 'md',
  variant = 'box',
  searchable = false,
  searchPlaceholder = 'Search...',
}: SelectProps) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchable || !q) return options;
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.description ?? ''} ${opt.value} ${opt.keywords ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, searchQuery, searchable]);

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      return;
    }
    if (searchable) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open, searchable]);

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

  const heightClass = size === 'sm' ? 'h-9 min-h-9 text-[13px]' : 'h-10 min-h-10 text-[13px]';
  const triggerClass =
    variant === 'underline'
      ? `flex w-full items-center justify-between gap-2 rounded-none border-0 border-b-[1.5px] bg-transparent px-0 text-start text-[15px] text-[#0e0f12] transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer h-[44px] min-h-[44px] ${
          open
            ? 'border-b-[#0e0f12]'
            : 'border-b-[#cbd5e1] hover:border-b-[#64748b]'
        }`
      : `flex w-full items-center justify-between gap-2 rounded-xl border border-[#cbd5e1] bg-white px-3 text-start text-[#172033] transition-colors hover:border-[#94a3b8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16284d]/20 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer ${heightClass} ${
          open ? 'border-[#16284d] ring-2 ring-[#16284d]/10' : ''
        }`;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={triggerClass}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {icon ? <span className="shrink-0 text-ink/40">{icon}</span> : null}
          <span className={`truncate ${selected ? 'text-[#172033]' : 'text-[#98a2b3]'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink/45 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-labelledby={controlId}
          className="absolute start-0 top-[calc(100%+6px)] z-50 w-full min-w-[14rem] overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_16px_36px_-12px_rgba(15,23,42,0.24)]"
        >
          {searchable ? (
            <div className="border-b border-black/[0.06] bg-white p-1.5">
              <div className="flex items-center gap-1.5 rounded-lg bg-[#f8fafc] px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 shrink-0 text-ink/40" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-[13px] text-[#172033] placeholder:text-ink/40 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          <div className="max-h-60 overflow-y-auto p-1.5">
            {filteredOptions.length === 0 ? (
              <div className="px-2.5 py-3 text-center text-xs text-ink/45">No matches</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-[13px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#f4f8ff] font-semibold text-[#16284d]'
                        : 'text-[#172033] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.description ? (
                        <span className="block truncate text-[11px] font-normal text-ink/50">
                          {opt.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#16284d]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
