import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimLower = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const optionalText = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export class RegisterDto {
  @Transform(trimLower)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128)
  password!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters' })
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @Transform(optionalText)
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'Enter a valid phone number' })
  phone?: string;

  @IsOptional()
  @IsIn(['PASSENGER', 'DRIVER'], { message: 'Role must be PASSENGER or DRIVER' })
  role: 'PASSENGER' | 'DRIVER' = 'PASSENGER';

  @IsOptional()
  @IsIn(['en', 'rw', 'ar'])
  preferredLocale: 'en' | 'rw' | 'ar' = 'en';
}

export class LoginDto {
  @Transform(trimLower)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(1, { message: 'Password is required' })
  @MaxLength(128)
  password!: string;
}

export class ForgotPasswordDto {
  @Transform(trimLower)
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(255)
  email!: string;
}

export class ResetPasswordDto {
  @Transform(trim)
  @IsString()
  @MinLength(10)
  @MaxLength(2048)
  token!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128)
  password!: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters' })
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @Transform(optionalText)
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'Enter a valid phone number' })
  phone?: string | null;

  @IsOptional()
  @IsIn(['en', 'rw', 'ar'])
  preferredLocale?: 'en' | 'rw' | 'ar';

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(150)
  universityOrOrg?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'Enter a valid emergency phone number' })
  emergencyContactPhone?: string | null;

  @IsOptional()
  @Transform(optionalText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export type RegisterInput = RegisterDto;
export type LoginInput = LoginDto;
export type ForgotPasswordInput = ForgotPasswordDto;
export type ResetPasswordInput = ResetPasswordDto;
export type UpdateProfileInput = UpdateProfileDto;
