import { Injectable, CanActivate, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@assetflow/shared';

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

@Injectable()
export class AuthStubGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    
    // Extract mock user properties from headers or default to Admin
    const userRole = (request.headers['x-user-role'] as Role) || Role.Admin;
    const userId = request.headers['x-user-id'] || 'mock-user-id-123';
    const userName = request.headers['x-user-name'] || 'Mock User';

    const mockUser = {
      id: userId,
      name: userName,
      role: userRole,
      email: `${userName.toLowerCase().replace(/\s+/g, '')}@example.com`,
    };

    request.user = mockUser;

    if (!requiredRoles) {
      return true;
    }

    return requiredRoles.includes(userRole);
  }
}
