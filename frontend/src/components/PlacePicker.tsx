import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { ReferenceLocation } from '../types/api.ts';

export interface PlaceSelection {
  kind: 'reference' | 'custom';
  /** Reference location id. Set only when kind is 'reference'. */
  id?: string;
  name: string;
  lat?: number;
  lng?: number;
}

interface PlacePickerProps {
  id: string;
  locations: ReferenceLocation[];
  value: PlaceSelection | null;
  onChange: (place: PlaceSelection | null) => void;
  placeholder?: string;
}

interface RemotePlace {
  name: string;
  lat: number;
  lng: number;
}

function shortName(displayName: string): string {
  return displayName.split(',').slice(0, 2).join(',').trim();
}

/**
 * Place field with auto-complete.
 * Suggestions come from the saved places and from OpenStreetMap (Rwanda only).
 * The user can also keep a place they typed by hand, with no coordinates.
 */
export function PlacePicker({
  id,
  locations,
  value,
  onChange,
  placeholder = 'Type a place, e.g. your village or street',
}: PlacePickerProps) {
  const [query, setQuery] = useState(value?.name ?? '');
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<RemotePlace[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  // Keep the box in sync when a place is set from outside (defaults, reset).
  useEffect(() => {
    setQuery((prev) => (value && value.name !== prev ? value.name : prev));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Ask OpenStreetMap for places in Rwanda while the user types.
  useEffect(() => {
    const text = query.trim();
    if (!open || text.length < 3) {
      setRemote([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=rw&q=${encodeURIComponent(text)}`,
        { signal: controller.signal, headers: { Accept: 'application/json' } }
      )
        .then((res) => (res.ok ? res.json() : []))
        .then((rows: Array<{ display_name?: string; lat?: string; lon?: string }>) => {
          setRemote(
            (Array.isArray(rows) ? rows : [])
              .filter((row) => row.display_name && row.lat && row.lon)
              .map((row) => ({
                name: shortName(row.display_name as string),
                lat: Number(row.lat),
                lng: Number(row.lon),
              }))
          );
        })
        .catch(() => undefined);
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const referenceMatches = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return locations.slice(0, 6);
    return locations.filter((loc) =>
      `${loc.name} ${loc.district} ${loc.slug}`.toLowerCase().includes(text)
    );
  }, [locations, query]);

  const typed = query.trim();
  const showCustomOption =
    typed.length >= 2 &&
    !(value && value.name.toLowerCase() === typed.toLowerCase()) &&
    !referenceMatches.some((loc) => loc.name.toLowerCase() === typed.toLowerCase());

  const pick = (place: PlaceSelection) => {
    setQuery(place.name);
    onChange(place);
    setOpen(false);
  };

  const handleType = (text: string) => {
    setQuery(text);
    setOpen(true);
    const name = text.trim();
    if (name.length < 2) {
      onChange(null);
    } else {
      // A typed place is a custom place until the user picks a suggestion.
      onChange({ kind: 'custom', name });
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="flex items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3 transition-colors focus-within:border-[#16284d] focus-within:ring-2 focus-within:ring-[#16284d]/10">
        <Search className="h-3.5 w-3.5 shrink-0 text-ink/40" aria-hidden="true" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          onChange={(e) => handleType(e.target.value)}
          onFocus={() => setOpen(true)}
          className="h-10 w-full bg-transparent text-[13px] text-[#172033] placeholder:text-ink/40 focus:outline-none"
        />
      </div>

      {open ? (
        <div
          id={`${id}-list`}
          role="listbox"
          className="absolute start-0 top-[calc(100%+6px)] z-50 w-full min-w-[14rem] overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_16px_36px_-12px_rgba(15,23,42,0.24)]"
        >
          <div className="max-h-64 overflow-y-auto p-1.5">
            {referenceMatches.map((loc) => (
              <button
                key={loc.id}
                type="button"
                role="option"
                aria-selected={value?.id === loc.id}
                onClick={() =>
                  pick({
                    kind: 'reference',
                    id: loc.id,
                    name: loc.name,
                    lat: loc.latitude,
                    lng: loc.longitude,
                  })
                }
                className="flex w-full flex-col rounded-lg px-2.5 py-2 text-start text-[13px] text-[#172033] transition-colors hover:bg-[#f8fafc] cursor-pointer"
              >
                <span className="truncate">{loc.name}</span>
                <span className="truncate text-[11px] text-ink/50">{loc.district}</span>
              </button>
            ))}

            {remote.map((place) => (
              <button
                key={`${place.name}-${place.lat}-${place.lng}`}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() =>
                  pick({ kind: 'custom', name: place.name, lat: place.lat, lng: place.lng })
                }
                className="flex w-full flex-col rounded-lg px-2.5 py-2 text-start text-[13px] text-[#172033] transition-colors hover:bg-[#f8fafc] cursor-pointer"
              >
                <span className="truncate">{place.name}</span>
                <span className="truncate text-[11px] text-ink/50">Rwanda</span>
              </button>
            ))}

            {showCustomOption ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => pick({ kind: 'custom', name: typed })}
                className="flex w-full flex-col rounded-lg px-2.5 py-2 text-start text-[13px] text-[#172033] transition-colors hover:bg-[#f8fafc] cursor-pointer"
              >
                <span className="truncate">Use “{typed}”</span>
                <span className="truncate text-[11px] text-ink/50">Your own place</span>
              </button>
            ) : null}

            {referenceMatches.length === 0 && remote.length === 0 && !showCustomOption ? (
              <div className="px-2.5 py-3 text-center text-xs text-ink/45">
                Type at least 2 characters for your own place.
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
