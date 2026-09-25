import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user);
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new ConflictException('Email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const viewerRole = await this.prisma.role.findUnique({ where: { name: 'viewer' } });

    const user = await this.prisma.user.create({
      data: {
        companyId: dto.companyId,
        email: dto.email.toLowerCase(),
        firstName: dto.firstName,
        lastName: dto.lastName,
        passwordHash,
        roles: viewerRole ? { create: { roleId: viewerRole.id } } : undefined,
      },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });

    return this.buildAuthResponse(user);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return this.sanitizeUser(user);
  }

  private buildAuthResponse(user: any) {
    const sanitized = this.sanitizeUser(user);
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      companyId: user.companyId,
      roles: sanitized.roles,
      permissions: sanitized.permissions,
    });

    return { accessToken, user: sanitized };
  }

  private sanitizeUser(user: any) {
    const roles = user.roles?.map((ur: any) => ur.role.name) ?? [];
    const permissions = user.roles?.flatMap((ur: any) =>
      ur.role.permissions?.map((rp: any) => `${rp.permission.resource}:${rp.permission.action}`) ?? [],
    ) ?? [];

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      companyId: user.companyId,
      isActive: user.isActive,
      roles,
      permissions: [...new Set(permissions)],
    };
  }
}
