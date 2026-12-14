import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Role, Status } from '@assetflow/shared';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    employee: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      employee: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    service = new AuthService(prismaMock as unknown as PrismaService);
  });

  describe('signup', () => {
    it('normalizes email, forces Employee role, and omits passwordHash from output', async () => {
      prismaMock.employee.findUnique.mockResolvedValue(null);
      prismaMock.employee.create.mockImplementation(async ({ data }) => ({
        id: 'emp-1',
        ...data,
      }));

      const result = await service.signup({
        email: 'Alice@Example.COM',
        name: 'Alice',
        password: 'StrongPassword123!',
      });

      expect(prismaMock.employee.findUnique).toHaveBeenCalledWith({
        where: { email: 'alice@example.com' },
      });
      expect(prismaMock.employee.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'alice@example.com',
            name: 'Alice',
            role: Role.Employee,
            status: Status.Active,
          }),
        }),
      );
      expect((result as Record<string, unknown>).passwordHash).toBeUndefined();
      expect(result.role).toBe(Role.Employee);
    });

    it('throws ConflictException when email is already registered', async () => {
      prismaMock.employee.findUnique.mockResolvedValue({ id: 'existing-1' });

      await expect(
        service.signup({
          email: 'alice@example.com',
          name: 'Alice',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns access and refresh tokens for an active employee with valid password', async () => {
      const passwordHash = await bcrypt.hash('Secret123!', 4);
      prismaMock.employee.findUnique.mockResolvedValue({
        id: 'emp-1',
        email: 'alice@example.com',
        name: 'Alice',
        role: Role.AssetManager,
        status: Status.Active,
        passwordHash,
      });

      const result = await service.login({
        email: 'ALICE@example.com',
        password: 'Secret123!',
      });

      expect(result.accessToken).toEqual(expect.any(String));
      expect(result.refreshToken).toEqual(expect.any(String));
      expect(result.user).toEqual({
        id: 'emp-1',
        email: 'alice@example.com',
        name: 'Alice',
        role: Role.AssetManager,
      });
    });

    it('throws UnauthorizedException for inactive users or wrong passwords', async () => {
      const passwordHash = await bcrypt.hash('Secret123!', 4);
      prismaMock.employee.findUnique.mockResolvedValue({
        id: 'emp-2',
        email: 'bob@example.com',
        status: Status.Inactive,
        passwordHash,
      });

      await expect(
        service.login({ email: 'bob@example.com', password: 'Secret123!' }),
      ).rejects.toThrow(UnauthorizedException);

      prismaMock.employee.findUnique.mockResolvedValue({
        id: 'emp-3',
        email: 'carol@example.com',
        status: Status.Active,
        passwordHash,
      });

      await expect(
        service.login({ email: 'carol@example.com', password: 'WrongPassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
