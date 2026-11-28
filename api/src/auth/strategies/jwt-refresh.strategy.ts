import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import type {
  JwtPayload,
  JwtRefreshUser,
} from '../interfaces/jwt_payload.interfaces';
import { extractCookieFromRequest } from './cookie-extractor.util';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    const secret = configService.get<string>('JWT_REFRESH_SECRET');
    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET is not configured');
    }

    super({
      jwtFromRequest: extractCookieFromRequest('refreshToken'),
      secretOrKey: secret,
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JwtPayload): JwtRefreshUser {
    const refreshToken = extractCookieFromRequest('refreshToken')(req);
    if (!refreshToken) {
      throw new ForbiddenException('Refresh token malformado');
    }

    return { ...payload, refreshToken };
  }
}
