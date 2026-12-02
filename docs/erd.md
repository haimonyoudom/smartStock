# SmartStock database ERD

This diagram reflects [`api/prisma/schema.prisma`](../api/prisma/schema.prisma).
`businessId` is present on every tenant-owned record and is used in service
queries to enforce business isolation.

```mermaid
erDiagram
    BUSINESS ||--o{ USER : employs
    BUSINESS ||--o{ SESSION : owns
    BUSINESS ||--o{ PRODUCT : owns
    BUSINESS ||--o{ SALE : records
    BUSINESS ||--o{ STOCK_MOVEMENT : records
    USER ||--o{ SESSION : has
    USER ||--o{ SALE : creates
    USER ||--o{ STOCK_MOVEMENT : performs
    SALE ||--o{ SALE_ITEM : contains
    PRODUCT ||--o{ SALE_ITEM : sold_as
    PRODUCT ||--o{ STOCK_MOVEMENT : changes

    BUSINESS {
        string id PK
        string name
        string businessType
        datetime createdAt
        datetime updatedAt
    }
    USER {
        string id PK
        string businessId FK
        string name
        string email UK
        string passwordHash
        UserRole role
        boolean active
        datetime createdAt
    }
    SESSION {
        string id PK
        string userId FK
        string businessId FK
        datetime expiresAt
        datetime createdAt
    }
    PRODUCT {
        string id PK
        string businessId FK
        string name
        string sku
        float sellingPrice
        int stockQuantity
        int lowStockThreshold
        boolean active
        datetime createdAt
    }
    SALE {
        string id PK
        string businessId FK
        string saleNumber
        string createdById FK
        datetime saleDate
        float totalAmount
        string paymentMethod
        string status
    }
    SALE_ITEM {
        string id PK
        string businessId FK
        string saleId FK
        string productId FK
        int quantity
        float unitPrice
        float subtotal
    }
    STOCK_MOVEMENT {
        string id PK
        string businessId FK
        string productId FK
        string userId FK
        string movementType
        int quantityChange
        string? reason
        datetime createdAt
    }
```

`BUSINESS` has many users, products, sessions, sales, and stock movements.
`SALE_ITEM.businessId` is not a direct foreign key to `BUSINESS`; it
participates in composite foreign keys to `SALE` and `PRODUCT`, ensuring each
sale item refers to a sale and product in the same business. A sale can have
zero or many sale items at the database level (the API requires at least one
when creating a sale). The `SALE_ITEM` join model resolves the sale/product
many-to-many relationship. Products also have many stock movements, while
users record sales and perform stock adjustments or sale movements.
