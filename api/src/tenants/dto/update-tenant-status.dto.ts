import { TenantStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateTenantStatusDto {
  @IsEnum(TenantStatus, {
    message: 'status debe ser ACTIVE, INACTIVE o SUSPENDED',
  })
  status!: TenantStatus;
}
