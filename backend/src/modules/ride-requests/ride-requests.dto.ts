import { Transform, Type } from 'class-transformer';
import {
  IsISO8601,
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

export class ListRideRequestsQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  origin?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  destination?: string;

  @IsOptional()
  @IsUUID('4')
  originLocationId?: string;

  @IsOptional()
  @IsUUID('4')
  destinationLocationId?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 30;
}

export class CreateRideRequestDto {
  @IsOptional()
  @IsUUID('4')
  originLocationId?: string | null;

  @IsOptional()
  @IsUUID('4')
  destinationLocationId?: string | null;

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

  @IsISO8601({ strict: false }, { message: 'Travel date is required' })
  travelDate!: string;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(80)
  preferredTimeWindow?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  seatsNeeded = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(500000)
  maxPricePerSeatRwf?: number | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class OfferJourneyToRequestDto {
  @IsUUID('4', { message: 'Select a valid published trip' })
  journeyId!: string;
}

export type ListRideRequestsQuery = ListRideRequestsQueryDto;
export type CreateRideRequestInput = CreateRideRequestDto;
