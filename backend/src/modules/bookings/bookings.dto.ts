import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const optionalText = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export class CreateBookingDto {
  @IsUUID('4', { message: 'Journey not found' })
  journeyId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  seatsRequested!: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(40)
  preferredDepartureTime?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(300)
  pickupNote?: string | null;

  @IsOptional()
  @Type(() => Number)
  @Min(-3.0)
  @Max(-1.0)
  passengerPickupLat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(28.8)
  @Max(31.0)
  passengerPickupLng?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(-3.0)
  @Max(-1.0)
  passengerDropoffLat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(28.8)
  @Max(31.0)
  passengerDropoffLng?: number | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  passengerDropoffName?: string | null;

  @IsOptional()
  @IsIn(['MOMO', 'CARD', 'PAY_ON_MEET'], { message: 'Choose a valid payment method' })
  paymentMethod: 'MOMO' | 'CARD' | 'PAY_ON_MEET' = 'MOMO';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(30)
  payerPhone?: string | null;
}

export class GuestBookingDto extends CreateBookingDto {
  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Enter your name' })
  @MaxLength(120)
  passengerName!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(160)
  passengerEmail!: string;

  @Transform(trim)
  @Matches(/^\+?[0-9 ]{7,20}$/, { message: 'Enter a valid phone number' })
  passengerPhone!: string;

  @IsOptional()
  @IsIn(['en', 'rw', 'ar'])
  preferredLocale: 'en' | 'rw' | 'ar' = 'en';
}

export class RespondBookingDto {
  @IsIn(['ACCEPT', 'REJECT'])
  action!: 'ACCEPT' | 'REJECT';
}

export class CancelBookingDto {
  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}

export class BookingLocationDto {
  @Type(() => Number)
  @Min(-90)
  @Max(90)
  lat!: number;

  @Type(() => Number)
  @Min(-180)
  @Max(180)
  lng!: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100000)
  accuracyM?: number | null;
}

export class DriverCompleteDto {
  @IsOptional()
  @IsBoolean()
  manualFallback = true;

  @IsOptional()
  @Type(() => Number)
  @Min(-90)
  @Max(90)
  lat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(-180)
  @Max(180)
  lng?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100000)
  accuracyM?: number | null;
}

export class DisputeBookingDto {
  @Transform(trim)
  @IsString()
  @MinLength(5, { message: 'Tell us what went wrong' })
  @MaxLength(500)
  reason!: string;
}

export type CreateBookingInput = CreateBookingDto;
export type GuestBookingInput = GuestBookingDto;
export type RespondBookingInput = RespondBookingDto;
export type CancelBookingInput = CancelBookingDto;
export type BookingLocationInput = BookingLocationDto;
export type DriverCompleteInput = DriverCompleteDto;
export type DisputeBookingInput = DisputeBookingDto;
