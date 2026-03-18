import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role, hasPermission } from '../../config/permissions.config';
import { IS_PUBLIC_KEY } from './jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const method: string = request.method;

    // Normalize path: strip query string, strip leading /api prefix if any
    const rawPath: string = request.route?.path ?? request.path;
    const path = rawPath.replace(/^\/api/, '');

    // Explicit role override via @Roles() decorator
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const role: Role = user?.role ?? Role.GUEST;

    if (requiredRoles?.length) {
      if (!requiredRoles.includes(role)) {
        throw new ForbiddenException('Insufficient permissions');
      }
      return true;
    }

    // Fall back to permissions config
    if (!hasPermission(role, method, path)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
