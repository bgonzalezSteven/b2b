import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PERMISSIONS } from '../common/constants/permissions.constants';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { TenantId } from '../common/decorators/tenant-id.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { CreateTenantOnboardingDto } from './dto/create-tenant-onboarding.dto';
import { QueryTenantDto } from './dto/query-tenant.dto';
import { UpdateTenantStatusDto } from './dto/update-tenant-status.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { TenantsService } from './tenants.service';

@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @UseGuards(TenantGuard)
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @Get('current')
  findCurrent(@TenantId() tenantId: string) {
    return this.tenantsService.findOne(tenantId);
  }

  @RequirePermissions(PERMISSIONS.TENANTS_READ)
  @Get()
  findAll(@Query() query: QueryTenantDto) {
    return this.tenantsService.findAll(query);
  }

  @RequirePermissions(PERMISSIONS.TENANTS_READ)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tenantsService.findOne(id);
  }

  @RequirePermissions(PERMISSIONS.TENANTS_MANAGE)
  @Post('onboarding')
  createOnboarding(@Body() dto: CreateTenantOnboardingDto) {
    return this.tenantsService.createOnboarding(dto);
  }

  @RequirePermissions(PERMISSIONS.TENANTS_MANAGE)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.update(id, dto);
  }

  @RequirePermissions(PERMISSIONS.TENANTS_MANAGE)
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantStatusDto,
  ) {
    return this.tenantsService.updateStatus(id, dto);
  }
}
