import { vi, type Mock } from 'vitest';

type ModelMock = Record<
  | 'findUnique'
  | 'findUniqueOrThrow'
  | 'findFirst'
  | 'findFirstOrThrow'
  | 'findMany'
  | 'create'
  | 'createMany'
  | 'update'
  | 'updateMany'
  | 'upsert'
  | 'delete'
  | 'deleteMany'
  | 'count',
  Mock
>;

function model(): ModelMock {
  return {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findFirst: vi.fn(),
    findFirstOrThrow: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    count: vi.fn(),
  };
}

type TransactionClient = {
  user: ModelMock;
  business: ModelMock;
  product: ModelMock;
  sale: ModelMock;
  saleItem: ModelMock;
  stockMovement: ModelMock;
  session: ModelMock;
};

export function createPrismaMock() {
  const prisma: TransactionClient & {
    $connect: Mock;
    $disconnect: Mock;
    $transaction: Mock;
  } = {
    user: model(),
    business: model(),
    product: model(),
    sale: model(),
    saleItem: model(),
    stockMovement: model(),
    session: model(),
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $transaction: vi.fn(async (
      callbackOrOperations:
        | ((client: TransactionClient) => unknown)
        | Promise<unknown>[],
    ) => {
      if (typeof callbackOrOperations === 'function') {
        return callbackOrOperations(prisma);
      }
      return Promise.all(callbackOrOperations);
    }),
  };

  return prisma;
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
