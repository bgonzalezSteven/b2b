import { Transform } from 'class-transformer';
import { TenantStatus } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateTenantDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre del negocio no puede estar vacío' })
  @MaxLength(100)
  name?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsEmail({}, { message: 'El correo del negocio no es válido' })
  email?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'El slug solo puede contener minúsculas, números y guiones',
  })
  @MaxLength(80)
  slug?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El taxId no puede estar vacío' })
  @MaxLength(40)
  taxId?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string;

  @IsOptional()
  @IsUUID('4', { message: 'membershipId debe ser un UUID válido' })
  membershipId?: string;

  @IsOptional()
  @IsEnum(TenantStatus, {
    message: 'status debe ser ACTIVE, INACTIVE o SUSPENDED',
  })
  status?: TenantStatus;
}
