import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const prisma = {
    user: {
      findFirst: vi.fn(),
    },
  };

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
});
