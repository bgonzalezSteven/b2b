import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/auth.dto';
import type {
  AuthUserResponse,
  JwtPayload,
} from './interfaces/jwt_payload.interfaces';

const AUTH_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  password: true,
  refreshToken: true,
  isSuperAdmin: true,
  isActive: true,
  roleId: true,
  tenantId: true,
  role: {
    select: {
      id: true,
      name: true,
      rolePermissions: {
        select: {
          permission: {
            select: {
              code: true,
            },
          },
        },
      },
    },
  },
  tenant: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      membership: {
        select: {
          id: true,
          name: true,
          maxUsers: true,
          hasKitchen: true,
          hasInventory: true,
        },
      },
    },
  },
} as const;

type SelectedAuthUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  refreshToken: string | null;
  isSuperAdmin: boolean;
  isActive: boolean;
  roleId: string;
  tenantId: string | null;
  role: {
    id: string;
    name: string;
    rolePermissions: Array<{
      permission: {
        code: string;
      };
    }>;
  };
  tenant: AuthUserResponse['tenant'];
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private sanitizeUser(user: SelectedAuthUser): AuthUserResponse {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      isActive: user.isActive,
      roleId: user.roleId,
      tenantId: user.tenantId,
      role: {
        id: user.role.id,
        name: user.role.name,
      },
      permissions: user.role.rolePermissions.map((rp) => rp.permission.code),
      tenant: user.tenant,
    };
  }

  private assertActiveTenant(user: SelectedAuthUser): void {
    if (!user.isSuperAdmin && user.tenant && user.tenant.status !== 'ACTIVE') {
      throw new ForbiddenException(
        'El negocio asociado a esta cuenta no se encuentra activo',
      );
    }
  }

  private async issueAndPersistTokens(
    user: SelectedAuthUser,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      role: user.role.name,
      isSuperAdmin: user.isSuperAdmin,
      tenantId: user.tenantId,
    });

    await this.updateRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }

  async getMe(userId: string): Promise<AuthUserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: AUTH_USER_SELECT,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Usuario no encontrado o inactivo');
    }

    this.assertActiveTenant(user);
    return this.sanitizeUser(user);
  }

  async login(loginDto: LoginDto): Promise<{
    tokens: { accessToken: string; refreshToken: string };
    user: AuthUserResponse;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
      select: AUTH_USER_SELECT,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'Credenciales inválidas o cuenta inactiva',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    this.assertActiveTenant(user);
    const tokens = await this.issueAndPersistTokens(user);

    return {
      tokens,
      user: this.sanitizeUser(user),
    };
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: {
        id: userId,
        refreshToken: {
          not: null,
        },
      },
      data: {
        refreshToken: null,
      },
    });
  }

  async refreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: AUTH_USER_SELECT,
    });

    if (!user || !user.isActive || !user.refreshToken) {
      throw new UnauthorizedException('Acceso denegado');
    }

    this.assertActiveTenant(user);

    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      user.refreshToken,
    );
    if (!isRefreshTokenValid) {
      throw new UnauthorizedException('Acceso denegado');
    }

    return this.issueAndPersistTokens(user);
  }

  async generateTokens(
    payload: JwtPayload,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET');

    if (!accessSecret || !refreshSecret) {
      throw new Error('JWT secrets are not configured');
    }

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: '7d',
      }),
    ]);

    return { accessToken, refreshToken };
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: refreshTokenHash },
    });
  }
}
