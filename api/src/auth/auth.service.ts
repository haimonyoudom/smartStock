import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service.js';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { compare as compareBcrypt } from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { JWT_TTL_SECONDS } from './auth.constants.js';
import { isJwtValidationError } from './jwt-errors.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    try {
      const user = await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const existing = await tx.user.findUnique({ where: { email } });
        if (existing) throw new ConflictException('Email is already registered');

        return tx.user.create({
          data: {
            email,
            name: dto.name,
            passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
            role: 'OWNER',
            business: { create: { name: dto.businessName, businessType: dto.businessType } },
          },
          include: { business: true },
        });
      });
      return this.createSession(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login({ email, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() }, include: { business: true } });
    if (!user || !user.active) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isLegacyBcrypt = /^\$2[aby]\$\d{2}\$/.test(user.passwordHash);
    const passwordMatches = isLegacyBcrypt
      ? await compareBcrypt(password, user.passwordHash)
      : user.passwordHash.startsWith('$argon2')
        ? await argon2.verify(user.passwordHash, password)
        : false;
    if (!passwordMatches) throw new UnauthorizedException('Invalid credentials');

    if (isLegacyBcrypt) {
      await this.prisma.user.updateMany({
        where: { id: user.id, passwordHash: user.passwordHash },
        data: { passwordHash: await argon2.hash(password, { type: argon2.argon2id }) },
      });
    }

    return this.createSession(user);
  }

  async getSessionUser(sessionId: string) {
    const session = await this.prisma.session.findUnique({ where: { id: sessionId }, include: { user: { include: { business: true } } } });
    if (!session || session.expiresAt <= new Date() || !session.user.active) return null;
    return {
      id: session.user.id,
      businessId: session.businessId,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
      active: session.user.active,
      business: {
        id: session.user.business.id,
        name: session.user.business.name,
        businessType: session.user.business.businessType,
      },
    };
  }

  async logout(token?: string) {
    if (!token) return;
    try {
      const claims = await this.jwtService.verifyAsync<{ sid?: unknown }>(token);
      if (typeof claims.sid === 'string') {
        await this.prisma.session.deleteMany({ where: { id: claims.sid } });
      }
    } catch (error) {
      if (!isJwtValidationError(error)) throw error;
    }
  }

  private async createSession(user: { id: string; businessId: string; email: string; role: 'OWNER' | 'CASHIER'; name: string; active: boolean; business: { id: string; name: string; businessType: string } }) {
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + JWT_TTL_SECONDS * 1000);
    await this.prisma.session.create({
      data: { id, userId: user.id, businessId: user.businessId, expiresAt },
    });
    const accessToken = await this.jwtService.signAsync({ sid: id }, { subject: user.id });
    return {
      accessToken,
      user: {
        id: user.id,
        businessId: user.businessId,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        business: user.business,
      },
    };
  }

  publicUser(user: { id: string; name: string; email: string; role: 'OWNER' | 'CASHIER'; active: boolean }) {
    return { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active };
  }
}
