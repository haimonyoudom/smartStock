import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const prisma = createPrismaMock();

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('scopes user reads to the authenticated business and excludes credentials', async () => {
    const user = { id: 'user-a', name: 'Owner A', email: 'owner-a@test.local', role: 'OWNER', active: true };
    prisma.user.findFirst.mockResolvedValue(user);

    await expect(service.findOne('user-a', 'business-a')).resolves.toEqual(user);
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { id: 'user-a', businessId: 'business-a' },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
  });

  it('returns not found for a user outside the authenticated business', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(service.findOne('user-b', 'business-a')).rejects.toThrow(NotFoundException);
  });

  it('creates cashier accounts with an Argon2id hash and never returns it', async () => {
    const cashier = {
      id: 'cashier-a',
      name: 'Cashier A',
      email: 'cashier-a@test.local',
      role: 'CASHIER',
      active: true,
    };
    prisma.user.create.mockResolvedValue(cashier);

    const result = await service.createCashier({
      name: cashier.name,
      email: cashier.email,
      password: 'password123',
    }, 'business-a');

    const createArgs = prisma.user.create.mock.calls[0][0];
    expect(createArgs.data.passwordHash).toMatch(/^\$argon2id\$/);
    await expect(argon2.verify(createArgs.data.passwordHash, 'password123')).resolves.toBe(true);
    expect(result).toEqual(cashier);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('stores cashier email in lowercase', async () => {
    prisma.user.create.mockResolvedValue({
      id: 'cashier-a',
      name: 'Cashier A',
      email: 'cashier-a@test.local',
      role: 'CASHIER',
      active: true,
    });

    await service.createCashier({
      name: 'Cashier A',
      email: 'Cashier-A@TEST.LOCAL',
      password: 'password123',
    }, 'business-a');

    expect(prisma.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ email: 'cashier-a@test.local' }),
    }));
  });

  it('converts a duplicate email Prisma error to a conflict', async () => {
    prisma.user.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '7.10.1' },
    ));

    await expect(service.createCashier({
      name: 'Cashier A',
      email: 'cashier-a@test.local',
      password: 'password123',
    }, 'business-a')).rejects.toThrow(ConflictException);
  });

  it('lists users only in the requested business and omits password hashes', async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.findAll('business-a');

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { businessId: 'business-a' },
      select: { id: true, name: true, email: true, role: true, active: true },
      orderBy: { name: 'asc' },
      skip: 0,
      take: 10,
    });
    expect(prisma.user.findMany.mock.calls[0][0].select).not.toHaveProperty('passwordHash');
  });

  it('updates cashier status using both user and business identifiers', async () => {
    const updatedUser = {
      id: 'cashier-a',
      name: 'Cashier A',
      email: 'cashier-a@test.local',
      role: 'CASHIER',
      active: false,
    };
    prisma.user.findFirst
      .mockResolvedValueOnce({ id: 'cashier-a', role: 'CASHIER' })
      .mockResolvedValueOnce(updatedUser);
    prisma.user.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.setActive('cashier-a', false, 'business-a')).resolves.toEqual(updatedUser);
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'cashier-a', businessId: 'business-a', role: 'CASHIER' },
      data: { active: false },
    });
  });

  it('does not update a user outside the authenticated business', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(service.setActive('cashier-b', false, 'business-a')).rejects.toThrow(NotFoundException);
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
  });

  it('protects the owner account from deactivation', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'owner-a', role: 'OWNER' });

    await expect(service.setActive('owner-a', false, 'business-a'))
      .rejects.toThrow(ConflictException);
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
  });
});
