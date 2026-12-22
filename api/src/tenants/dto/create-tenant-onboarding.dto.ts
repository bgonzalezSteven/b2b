import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateTenantOnboardingDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'El nombre del negocio es requerido' })
  @MaxLength(100, { message: 'El nombre no puede superar los 100 caracteres' })
  name!: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'El correo del negocio no es válido' })
  email!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'El slug solo puede contener minúsculas, números y guiones',
  })
  @MaxLength(80, { message: 'El slug no puede superar los 80 caracteres' })
  slug?: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'La identificación fiscal (taxId) es requerida' })
  @MaxLength(40, { message: 'El taxId no puede superar los 40 caracteres' })
  taxId!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'El teléfono no puede superar los 30 caracteres' })
  phone?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200, {
    message: 'La dirección no puede superar los 200 caracteres',
  })
  address?: string;

  @IsUUID('4', { message: 'membershipId debe ser un UUID válido' })
  membershipId!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'El nombre del administrador es requerido' })
  @MaxLength(100, {
    message: 'El nombre del administrador no puede superar los 100 caracteres',
  })
  adminName!: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'El correo del administrador no es válido' })
  adminEmail!: string;

  @IsString()
  @MinLength(6, {
    message: 'La contraseña del administrador debe tener al menos 6 caracteres',
  })
  @MaxLength(100, {
    message: 'La contraseña no puede superar los 100 caracteres',
  })
  adminPassword!: string;
}
