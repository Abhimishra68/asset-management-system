import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@assetflow/shared';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: jest.Mocked<Pick<Reflector, 'getAllAndOverride'>>;
  let guard: RolesGuard;

  const createContext = (user?: { role?: Role }): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows access when no roles metadata is defined', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows access when user possesses one of the required roles', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.Admin, Role.AssetManager]);
    expect(guard.canActivate(createContext({ role: Role.AssetManager }))).toBe(true);
  });

  it('denies access when user is missing or lacks a required role', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.Admin]);
    expect(guard.canActivate(createContext(undefined))).toBe(false);
    expect(guard.canActivate(createContext({ role: Role.Employee }))).toBe(false);
  });
});
