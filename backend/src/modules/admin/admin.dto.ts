import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const optionalText = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export class UpdateUserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED', 'DEACTIVATED'])
  status!: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
}

export class ReviewVerificationDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  reviewNotes?: string | null;
}

export class ResolveReportDto {
  @IsIn(['IN_REVIEW', 'RESOLVED', 'DISMISSED'])
  status!: 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  adminNotes?: string | null;
}

export class ProcessWithdrawalDto {
  @IsIn(['APPROVED', 'PAID', 'REJECTED'])
  status!: 'APPROVED' | 'PAID' | 'REJECTED';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  referenceCode?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @IsOptional()
  @IsBoolean()
  disburseViaKeyypress?: boolean;
}

export class ResolveDisputeDto {
  @IsIn(['RELEASE_TO_DRIVER', 'REFUND_PASSENGER'])
  resolution!: 'RELEASE_TO_DRIVER' | 'REFUND_PASSENGER';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @IsOptional()
  @IsBoolean()
  disburseViaKeyypress?: boolean;
}
