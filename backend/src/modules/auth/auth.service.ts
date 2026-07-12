import { Injectable, ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { Role, Status } from '@assetflow/shared';

@Injectable()
export class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || 'assetflow-jwt-super-secret-key';
  private readonly jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'assetflow-jwt-refresh-super-secret-key';

  constructor(private prisma: PrismaService) {}

  /**
   * Signup an employee. Force role to Employee regardless of request payload.
   */
  async signup(dto: SignupDto) {
    const existing = await this.prisma.employee.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const employee = await this.prisma.employee.create({
      data: {
        email: dto.email.toLowerCase(),
        name: dto.name,
        passwordHash,
        role: Role.Employee, // Lock to Employee
        status: Status.Active,
      },
    });

    // Don't return password hash
    const { passwordHash: _, ...result } = employee;
    return result;
  }

  /**
   * Log in user, return tokens.
   */
  async login(dto: LoginDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!employee || employee.status === Status.Inactive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(dto.password, employee.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { id: employee.id, email: employee.email, role: employee.role };
    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
      user: {
        id: employee.id,
        email: employee.email,
        name: employee.name,
        role: employee.role,
      },
    };
  }

  /**
   * Refresh Access & Refresh Tokens
   */
  async refresh(token: string) {
    try {
      const payload = jwt.verify(token, this.jwtRefreshSecret) as { id: string; email: string; role: Role };
      
      // Fetch latest employee data to ensure role or status hasn't changed
      const employee = await this.prisma.employee.findUnique({
        where: { id: payload.id },
      });

      if (!employee || employee.status === Status.Inactive) {
        throw new UnauthorizedException('User is inactive or no longer exists');
      }

      const newPayload = { id: employee.id, email: employee.email, role: employee.role };
      const accessToken = this.generateAccessToken(newPayload);
      const refreshToken = this.generateRefreshToken(newPayload);

      return {
        accessToken,
        refreshToken,
        user: {
          id: employee.id,
          email: employee.email,
          name: employee.name,
          role: employee.role,
        },
      };
    } catch (e) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Forgot Password - generates a reset token and stubs SMTP console logs
   */
  async forgotPassword(email: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Silently return to avoid email enumeration attacks
    if (!employee) {
      return { message: 'If the email exists, a reset link will be sent.' };
    }

    const resetToken = jwt.sign(
      { id: employee.id, email: employee.email, purpose: 'reset-password' },
      this.jwtSecret,
      { expiresIn: '1h' },
    );

    // Mock email sending
    console.log(`[SMTP Stub] Sending email to ${employee.email}`);
    console.log(`[SMTP Stub] Password Reset Link: http://localhost:5173/reset-password?token=${resetToken}`);

    return { message: 'If the email exists, a reset link will be sent.' };
  }

  private generateAccessToken(payload: any): string {
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '15m' });
  }

  private generateRefreshToken(payload: any): string {
    return jwt.sign(payload, this.jwtRefreshSecret, { expiresIn: '7d' });
  }

  verifyAccessToken(token: string) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (e) {
      throw new UnauthorizedException('Invalid access token');
    }
  }
}
