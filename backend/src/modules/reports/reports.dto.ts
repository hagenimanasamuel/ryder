import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateReportDto {
  @IsOptional()
  @IsUUID('4')
  reportedUserId?: string | null;

  @IsOptional()
  @IsUUID('4')
  journeyId?: string | null;

  @IsOptional()
  @IsUUID('4')
  bookingId?: string | null;

  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  reason!: string;

  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'Please give a little more detail' })
  @MaxLength(1500)
  details!: string;
}

export type CreateReportInput = CreateReportDto;
