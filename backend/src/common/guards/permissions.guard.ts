import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasPermission, type AuthenticatedUser, type Permission } from '@smart-campus/shared';
import {
  REQUIRED_ANY_PERMISSIONS_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredPermissions = this.reflector.getAllAndOverride<Permission[] | undefined>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredAnyPermissions = this.reflector.getAllAndOverride<Permission[] | undefined>(
      REQUIRED_ANY_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const hasAllRequirement = Boolean(requiredPermissions && requiredPermissions.length > 0);
    const hasAnyRequirement = Boolean(requiredAnyPermissions && requiredAnyPermissions.length > 0);

    if (!hasAllRequirement && !hasAnyRequirement) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Forbidden');
    }

    if (
      hasAllRequirement &&
      !requiredPermissions!.every((perm) =>
        hasPermission(user.role, perm, { isManager: user.isManager }),
      )
    ) {
      throw new ForbiddenException('Insufficient permissions');
    }

    if (
      hasAnyRequirement &&
      !requiredAnyPermissions!.some((perm) =>
        hasPermission(user.role, perm, { isManager: user.isManager }),
      )
    ) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
