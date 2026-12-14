import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { aBusiness, aSession, aUser } from '../testing/fixtures.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const owner = {
    ...aUser({
      id: 'owner-1',
      name: 'Owner',
      email: 'owner@example.test',
      passwordHash: '',
      role: 'OWNER',
    }),
    business: aBusiness(),
  };
  const prisma = createPrismaMock();
  const jwtService = {
    signAsync: vi.fn(),
  };
  let service: AuthService;

  beforeEach(async () => {
    vi.clearAllMocks();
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
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(registeredOwner);

    const result = await service.register({
      businessName: 'Shop',
      businessType: 'Retail',
      name: owner.name,
      email: owner.email,
      password: 'password123',
    });

    const createArgs = prisma.user.create.mock.calls[0][0];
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
    prisma.user.findUnique.mockResolvedValue({ ...aUser(owner), ...owner, passwordHash });

    await expect(service.login({ email: owner.email, password: 'password123' }))
      .resolves.toMatchObject({ accessToken: 'signed-token', user: { id: owner.id } });
    expect(prisma.session.create).toHaveBeenCalledTimes(1);

    prisma.session.create.mockClear();
    await expect(service.login({ email: owner.email, password: 'wrong-password' }))
      .rejects.toThrow(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.login({ email: 'missing@example.test', password: 'password123' }))
      .rejects.toThrow(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('rejects an inactive user', async () => {
    prisma.user.findUnique.mockResolvedValue({
      ...aUser({ ...owner, active: false }),
      ...owner,
      active: false,
    });

    await expect(service.login({ email: owner.email, password: 'password123' }))
      .rejects.toThrow(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('rejects registration when the email is already registered', async () => {
    prisma.user.findUnique.mockResolvedValue(aUser({ email: owner.email }));

    await expect(service.register({
      businessName: 'Shop',
      businessType: 'Retail',
      name: owner.name,
      email: owner.email,
      password: 'password123',
    })).rejects.toThrow(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('returns null for an expired session', async () => {
    prisma.session.findUnique.mockResolvedValue({
      ...aSession({ expiresAt: new Date(0) }),
      user: { ...aUser(), business: aBusiness() },
    });

    await expect(service.getSessionUser('session-1')).resolves.toBeNull();
  });

  it('returns null when the session user is inactive', async () => {
    prisma.session.findUnique.mockResolvedValue({
      ...aSession(),
      user: { ...aUser({ active: false }), business: aBusiness() },
    });

    await expect(service.getSessionUser('session-1')).resolves.toBeNull();
  });
});
