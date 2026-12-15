import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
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

export class ListJourneysQueryDto {
  @IsOptional()
  @IsUUID('4')
  originLocationId?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  destination?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  area?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  minSeats?: number;

  @IsOptional()
  @IsIn(['soonest', 'cheapest'])
  sort: 'soonest' | 'cheapest' = 'soonest';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

export class CreateJourneyDto {
  @IsUUID('4', { message: 'Choose a vehicle' })
  vehicleId!: string;

  @IsOptional()
  @IsUUID('4')
  originLocationId?: string | null;

  @IsOptional()
  @IsUUID('4')
  destinationLocationId?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  areaName?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  originName?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(-3.0)
  @Max(-1.0)
  originLat?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(28.8)
  @Max(31.0)
  originLng?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  destinationName?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(-3.0)
  @Max(-1.0)
  destinationLat?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(28.8)
  @Max(31.0)
  destinationLng?: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(250)
  pickupDescription?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  pickupRadiusKm = 5;

  @IsOptional()
  @IsBoolean()
  acceptsEnRoutePickups = true;

  @IsOptional()
  @IsBoolean()
  isFlexibleDeparture = true;

  @IsOptional()
  @IsBoolean()
  instantBook = false;

  @IsOptional()
  @IsISO8601({ strict: false }, { message: 'Departure time is not valid' })
  departureAt?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  totalSeats!: number;

  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(500000)
  pricePerSeatRwf!: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(600)
  description?: string | null;

  @IsOptional()
  @IsUUID('4')
  fulfillRequestId?: string | null;
}

export class UpdateJourneyDto {
  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  areaName?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(250)
  pickupDescription?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  pickupRadiusKm?: number;

  @IsOptional()
  @IsBoolean()
  acceptsEnRoutePickups?: boolean;

  @IsOptional()
  @IsBoolean()
  isFlexibleDeparture?: boolean;

  @IsOptional()
  @IsBoolean()
  instantBook?: boolean;

  @IsOptional()
  @IsISO8601({ strict: false }, { message: 'Departure time is not valid' })
  departureAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(500000)
  pricePerSeatRwf?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  totalSeats?: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(600)
  description?: string | null;

  @IsOptional()
  @IsUUID('4')
  fulfillRequestId?: string | null;
}

export class UpdateJourneyLocationDto {
  @Type(() => Number)
  @Min(-3.0)
  @Max(-1.0)
  lat!: number;

  @Type(() => Number)
  @Min(28.8)
  @Max(31.0)
  lng!: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  locationName?: string | null;
}

export class CancelJourneyDto {
  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}

export class UpdateJourneyStatusDto {
  @IsIn(['IN_PROGRESS', 'COMPLETED'])
  status!: 'IN_PROGRESS' | 'COMPLETED';
}

export type ListJourneysQuery = ListJourneysQueryDto;
export type CreateJourneyInput = CreateJourneyDto;
export type UpdateJourneyInput = UpdateJourneyDto;
export type UpdateJourneyLocationInput = UpdateJourneyLocationDto;
