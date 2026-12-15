import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class RequestWithdrawalDto {
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(5000000)
  grossAmountRwf!: number;

  @IsIn(['MOMO', 'CARD'])
  payoutMethod: 'MOMO' | 'CARD' = 'MOMO';

  @Transform(trim)
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  payoutDestination!: string;
}

export type RequestWithdrawalInput = RequestWithdrawalDto;
