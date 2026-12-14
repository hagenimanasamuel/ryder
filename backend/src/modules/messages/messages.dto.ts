import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMessageDto {
  @IsUUID('4')
  journeyId!: string;

  @IsOptional()
  @IsUUID('4')
  bookingId?: string | null;

  @IsOptional()
  @IsUUID('4')
  recipientId?: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Message cannot be empty' })
  @MaxLength(1500)
  body!: string;

  @IsOptional()
  @IsIn(['en', 'rw', 'ar'])
  sourceLocale?: 'en' | 'rw' | 'ar';
}

export class UnderstandMessageDto {
  @IsIn(['en', 'rw', 'ar'])
  targetLocale!: 'en' | 'rw' | 'ar';
}

export class ThreadQueryDto {
  @IsUUID('4')
  journeyId!: string;

  @IsOptional()
  @IsUUID('4')
  peerUserId?: string;
}
