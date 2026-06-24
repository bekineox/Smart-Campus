import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from '../common/types/auth.types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        process.env.JWT_SECRET || 'super-secret-key-for-development-only',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.usersService.user({ id: payload.sub });
    if (!user) {
      throw new UnauthorizedException();
    }

    // Verify tokenVersion hasn't been bumped (e.g., by logoutAllDevices)
    const tokenVersion = payload.tokenVersion ?? 0;
    if (user.tokenVersion !== tokenVersion) {
      throw new UnauthorizedException('Token has been invalidated.');
    }

    // Omit password from req.user
    const { password: _pw, ...result } = user;
    void _pw; // suppress unused variable lint
    return result;
  }
}
