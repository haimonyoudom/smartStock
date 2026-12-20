import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { CreateCashierDto } from './dto/create-cashier.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { paginated } from '../common/pagination.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll(businessId: string, query: UserQueryDto = new UserQueryDto()) {
    const where: Prisma.UserWhereInput = {
      businessId,
      ...(query.role ? { role: query.role } : {}),
      ...(query.active !== undefined ? { active: query.active } : {}),
      ...(query.search
        ? { OR: [{ name: { contains: query.search, mode: 'insensitive' } }, { email: { contains: query.search, mode: 'insensitive' } }] }
        : {}),
    };
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const select = { id: true, name: true, email: true, role: true, active: true };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginated(items, total, page, pageSize);
  }
  async findOne(id: string, businessId: string) {
    const user = await this.prisma.user.findFirst({ where: { id, businessId }, select: { id: true, name: true, email: true, role: true, active: true } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async createCashier(dto: CreateCashierDto, businessId: string) {
    try {
      return await this.prisma.user.create({
        data: {
          businessId,
          name: dto.name,
          email: dto.email.toLowerCase(),
          passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
          role: 'CASHIER',
        },
        select: { id: true, name: true, email: true, role: true, active: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async setActive(id: string, active: boolean, businessId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, businessId },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    if (user.role === 'OWNER') throw new ConflictException('Owner accounts cannot be deactivated');

    const updated = await this.prisma.user.updateMany({
      where: { id, businessId, role: 'CASHIER' },
      data: { active },
    });
    if (updated.count !== 1) throw new NotFoundException(`User ${id} not found`);

    const updatedUser = await this.prisma.user.findFirst({
      where: { id, businessId },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    if (!updatedUser) throw new NotFoundException(`User ${id} not found`);
    return updatedUser;
  }
}
