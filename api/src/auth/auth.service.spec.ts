import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const owner = {
    id: 'owner-1',
    businessId: 'business-1',
    name: 'Owner',
    email: 'owner@example.test',
    passwordHash: '',
    role: 'OWNER' as const,
    active: true,
    business: { id: 'business-1', name: 'Shop', businessType: 'Retail' },
  };
  const transaction = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(),
    user: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    session: {
      create: vi.fn(),
    },
  };
  const jwtService = {
    signAsync: vi.fn(),
  };
  let service: AuthService;

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof transaction) => Promise<unknown>) => callback(transaction),
    );
    jwtService.signAsync.mockResolvedValue('signed-token');
    prisma.session.create.mockResolvedValue({});

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  it('registers with an Argon2id hash and returns a signed session token', async () => {
    const registeredOwner = { ...owner, passwordHash: 'pending-hash' };
    transaction.user.findUnique.mockResolvedValue(null);
    transaction.user.create.mockResolvedValue(registeredOwner);

    const result = await service.register({
      businessName: 'Shop',
      businessType: 'Retail',
      name: owner.name,
      email: owner.email,
      password: 'password123',
    });

    const createArgs = transaction.user.create.mock.calls[0][0];
    expect(createArgs.data.passwordHash).toMatch(/^\$argon2id\$/);
    await expect(argon2.verify(createArgs.data.passwordHash, 'password123')).resolves.toBe(true);
    expect(result).toMatchObject({ accessToken: 'signed-token', user: { id: owner.id } });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      { sid: expect.any(String) },
      { subject: owner.id },
    );
  });

  it('logs in with a valid Argon2id password and rejects an incorrect password', async () => {
    const passwordHash = await argon2.hash('password123', { type: argon2.argon2id });
    prisma.user.findUnique.mockResolvedValue({ ...owner, passwordHash });

    await expect(service.login({ email: owner.email, password: 'password123' }))
      .resolves.toMatchObject({ accessToken: 'signed-token', user: { id: owner.id } });
    expect(prisma.session.create).toHaveBeenCalledTimes(1);

    prisma.session.create.mockClear();
    await expect(service.login({ email: owner.email, password: 'wrong-password' }))
      .rejects.toThrow(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });
});
