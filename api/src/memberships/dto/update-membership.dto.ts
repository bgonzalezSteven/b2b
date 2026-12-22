import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateMembershipDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la membresía no puede estar vacío' })
  @MaxLength(80, { message: 'El nombre no puede superar los 80 caracteres' })
  name?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(255, {
    message: 'La descripción no puede superar los 255 caracteres',
  })
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El precio debe ser un número válido con máximo 2 decimales' },
  )
  @Min(0, { message: 'El precio no puede ser negativo' })
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El máximo de usuarios debe ser un número entero' })
  @Min(1, { message: 'Debe permitir al menos 1 usuario' })
  @Max(500, { message: 'El máximo permitido es 500 usuarios' })
  maxUsers?: number;

  @IsOptional()
  @IsBoolean({ message: 'hasKitchen debe ser booleano' })
  hasKitchen?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'hasInventory debe ser booleano' })
  hasInventory?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'isActive debe ser booleano' })
  isActive?: boolean;
}
