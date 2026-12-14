import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const optionalText = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export class CreateReviewDto {
  @Transform(({ value }) => (typeof value === 'string' ? Number(value) : value))
  @IsInt()
  @Min(1, { message: 'Choose a rating from 1 to 5' })
  @Max(5, { message: 'Choose a rating from 1 to 5' })
  rating!: number;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  comment?: string | null;
}

export type CreateReviewInput = CreateReviewDto;
