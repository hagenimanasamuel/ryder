import { useRef, useState } from 'react';
import type { Vehicle } from '../types/api.ts';
import { compressImageFile } from '../utils/imageUpload.ts';
import { Alert } from './ui/Alert.tsx';
import { Button } from './ui/Button.tsx';
import { FormField } from './ui/FormField.tsx';

export interface VehicleFormValues {
  make: string;
  model: string;
  year: string;
  color: string;
  plateNumber: string;
  seatCapacity: string;
  photoUrls: string[];
}

interface VehicleFormModalProps {
  vehicle: Vehicle | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: VehicleFormValues) => Promise<void>;
}

const EMPTY_VALUES: VehicleFormValues = {
  make: '',
  model: '',
  year: String(new Date().getFullYear() - 5),
  color: '',
  plateNumber: '',
  seatCapacity: '4',
  photoUrls: [],
};

const MAX_PHOTOS = 4;

export function VehicleFormModal({ vehicle, saving, onClose, onSubmit }: VehicleFormModalProps) {
  const [values, setValues] = useState<VehicleFormValues>(
    vehicle
      ? {
          make: vehicle.make,
          model: vehicle.model,
          year: String(vehicle.year),
          color: vehicle.color,
          plateNumber: vehicle.plateNumber,
          seatCapacity: String(vehicle.seatCapacity),
          photoUrls: vehicle.photoUrls ?? [],
        }
      : EMPTY_VALUES
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setField = (key: keyof VehicleFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError(null);
    const remaining = MAX_PHOTOS - values.photoUrls.length;
    if (remaining <= 0) {
      setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }

    setPhotoBusy(true);
    const next: string[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      try {
        next.push(await compressImageFile(file));
      } catch (err) {
        setPhotoError(err instanceof Error ? err.message : 'Could not add that photo.');
      }
    }
    if (next.length > 0) {
      setValues((prev) => ({ ...prev, photoUrls: [...prev.photoUrls, ...next].slice(0, MAX_PHOTOS) }));
    }
    setPhotoBusy(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setValues((prev) => ({
      ...prev,
      photoUrls: prev.photoUrls.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">
            {vehicle ? 'Edit vehicle' : 'Add a vehicle'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-full px-2.5 py-1 text-xs font-medium text-ink/50 hover:bg-black/[0.06] hover:text-ink cursor-pointer"
          >
            Close
          </button>
        </div>

        <form
          className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit(values);
          }}
        >
          <FormField id="veh-make" label="Make">
            <input
              id="veh-make"
              required
              placeholder="Toyota"
              className="ryder-input"
              value={values.make}
              onChange={(e) => setField('make', e.target.value)}
            />
          </FormField>
          <FormField id="veh-model" label="Model">
            <input
              id="veh-model"
              required
              placeholder="Corolla"
              className="ryder-input"
              value={values.model}
              onChange={(e) => setField('model', e.target.value)}
            />
          </FormField>
          <FormField id="veh-year" label="Year">
            <input
              id="veh-year"
              type="number"
              min={1985}
              max={new Date().getFullYear() + 1}
              required
              className="ryder-input"
              value={values.year}
              onChange={(e) => setField('year', e.target.value)}
            />
          </FormField>
          <FormField id="veh-color" label="Color">
            <input
              id="veh-color"
              required
              placeholder="Silver"
              className="ryder-input"
              value={values.color}
              onChange={(e) => setField('color', e.target.value)}
            />
          </FormField>
          <FormField id="veh-plate" label="Plate number">
            <input
              id="veh-plate"
              required
              placeholder="RAE 123 A"
              className="ryder-input"
              value={values.plateNumber}
              onChange={(e) => setField('plateNumber', e.target.value)}
            />
          </FormField>
          <FormField id="veh-seats" label="Seat capacity">
            <input
              id="veh-seats"
              type="number"
              min={1}
              max={14}
              required
              className="ryder-input"
              value={values.seatCapacity}
              onChange={(e) => setField('seatCapacity', e.target.value)}
            />
          </FormField>

          <div className="sm:col-span-2 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink">
                Photos <span className="text-ink/45">({values.photoUrls.length}/{MAX_PHOTOS})</span>
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy || values.photoUrls.length >= MAX_PHOTOS}
                className="inline-flex items-center rounded-full border border-black/10 px-3 py-1.5 text-xs font-semibold text-ink hover:border-black/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {photoBusy ? 'Adding...' : 'Add photos'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
            </div>

            {values.photoUrls.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {values.photoUrls.map((url, index) => (
                  <div
                    key={`${index}-${url.slice(-12)}`}
                    className="relative aspect-square overflow-hidden rounded-lg border border-black/10 bg-[#fafafa]"
                  >
                    <img src={url} alt={`Vehicle photo ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => removePhoto(index)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-black/80 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink/50">
                Add up to {MAX_PHOTOS} photos. Passengers see them on the ride page.
              </p>
            )}
            {photoError ? <Alert tone="warning">{photoError}</Alert> : null}
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || photoBusy}>
              {saving ? 'Saving...' : vehicle ? 'Save changes' : 'Add vehicle'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
