import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const optionalText = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const MAX_VEHICLE_PHOTO_LENGTH = 700_000;

/** Accepts an https image URL or a base64 image data URL (jpeg, png or webp). */
@ValidatorConstraint({ name: 'isVehiclePhoto', async: false })
export class IsVehiclePhotoConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string') return false;
    if (value.length > MAX_VEHICLE_PHOTO_LENGTH) return false;
    if (/^https:\/\/[^\s]+$/i.test(value)) return true;
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  }

  defaultMessage(): string {
    return 'Each photo must be a JPEG, PNG or WebP image';
  }
}

/** A driving license expiry must be a real date that has not passed yet. */
@ValidatorConstraint({ name: 'isFutureDate', async: false })
export class IsFutureDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string') return false;
    const date = new Date(`${value}T23:59:59Z`);
    return !Number.isNaN(date.getTime()) && date > new Date();
  }

  defaultMessage(): string {
    return 'Driving license must not be expired';
  }
}

export class UpsertDriverProfileDto {
  @Transform(trim)
  @IsString()
  @MinLength(4)
  @MaxLength(60)
  licenseNumber!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'License expiry must be YYYY-MM-DD' })
  @Validate(IsFutureDateConstraint)
  licenseExpiry!: string;

  @IsOptional()
  @Transform(optionalText)
  @Matches(/^\d{4}$/, { message: 'Enter the last 4 digits of National ID or Passport' })
  nationalIdLast4?: string;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  bio?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(20, { each: true })
  languagesSpoken: string[] = ['en', 'rw'];
}

export class SubmitVerificationDto {
  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  submittedNotes?: string | null;
}

export class CreateVehicleDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  make!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  model!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1985)
  @Max(new Date().getFullYear() + 1)
  year!: number;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  color!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MinLength(4)
  @MaxLength(20)
  plateNumber!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  seatCapacity!: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4, { message: 'Add at most 4 photos' })
  @IsString({ each: true })
  @Validate(IsVehiclePhotoConstraint, { each: true })
  photoUrls?: string[];
}

export class UpdateVehicleDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  make?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  model?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1985)
  @Max(new Date().getFullYear() + 1)
  year?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  color?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MinLength(4)
  @MaxLength(20)
  plateNumber?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  seatCapacity?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4, { message: 'Add at most 4 photos' })
  @IsString({ each: true })
  @Validate(IsVehiclePhotoConstraint, { each: true })
  photoUrls?: string[];
}

export type UpsertDriverProfileInput = UpsertDriverProfileDto;
export type SubmitVerificationInput = SubmitVerificationDto;
export type CreateVehicleInput = CreateVehicleDto;
export type UpdateVehicleInput = UpdateVehicleDto;
