import { Transform } from 'class-transformer';
import { TenantStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class QueryTenantDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(TenantStatus, {
    message: 'status debe ser ACTIVE, INACTIVE o SUSPENDED',
  })
  status?: TenantStatus;

  @IsOptional()
  @IsUUID('4', { message: 'membershipId debe ser un UUID válido' })
  membershipId?: string;
}
