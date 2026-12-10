# ERD — Prisma Models

Entity-relationship diagram for the 28 models in `prisma/schema.prisma` (PostgreSQL). The equivalent physical DDL is `database/schema.sql`.

Mermaid is used for rendering (GitHub renders `erDiagram` blocks natively).

## Enforced foreign keys

Nine relations are declared as Prisma relations and enforced in the database (all `onDelete: Cascade` unless noted):

- `User ← Address.userId`
- `User ← Account.userId` (NextAuth)
- `User ← Session.userId` (NextAuth)
- `Question ← Answer.questionId`
- `Product ← Review.productId`
- `Product ← Question.productId`
- `Product ← Waitlist.productId`
- `Product ← UgcPost.productId`
- `Order ← OrderItem.orderId` (Cascade) and `Product ← OrderItem.productId` (`SetNull` — deleting a product keeps the ledger row, with `productId` nulled out)

## Logical references (by design, no FK)

The domain is intentionally decoupled for the storefront's catalog resilience:

- `Order.email` → the customer's email (orders survive account deletion)
- `Product.sizeChartTemplateId` → `SizeChartTemplate.id` (string reference)
- Shopping cart / wishlist state lives client-side; order line items are stored both in `Order.orderItems` (Jsonb) and as normalized `OrderItem` rows (dual-write — see `lib/orderRecords.ts`)

## Diagram

```mermaid
erDiagram
    User ||--o{ Account : "has"
    User ||--o{ Session : "has"
    User ||--o{ Address : "has"
    Question ||--o{ Answer : "has"
    Product ||--o{ Review : "has"
    Product ||--o{ Question : "has"
    Product ||--o{ Waitlist : "has"
    Product ||--o{ UgcPost : "has"
    Order ||--o{ OrderItem : "contains"
    Product ||--o{ OrderItem : "sold as"
    Order ||--o{ Payment : "settled by"

    User {
        string id PK
        string email UK "unique"
        string passwordHash "bcrypt"
        string role "admin | user"
        string status "Active | Suspended"
        float balance "cashback wallet"
        datetime joinedDate
    }
    Account {
        string id PK
        string userId FK
        string provider
        string providerAccountId
    }
    Session {
        string id PK
        string sessionToken UK "unique"
        string userId FK
        datetime expires
    }
    VerificationToken {
        string identifier
        string token UK "unique"
    }
    Address {
        string id PK "uuid"
        string type "Shipping | Billing"
        string userId FK
        string city
        string phone
    }

    Product {
        int id PK "serial"
        string sku
        string title
        string category "indexed"
        float price "indexed"
        json variants
        json richDetails
        json tabs
        json translations
        bool arEnabled
        json threeSixtyFrames
        string sizeChartTemplateId "logical ref"
    }
    SizeChartTemplate {
        string id PK "uuid"
        string name
        json headers
        json rows
    }
    Review {
        string id PK "uuid"
        int productId FK "on delete cascade"
        string author
        float rating
        datetime date
    }
    Question {
        string id PK "uuid"
        int productId FK "on delete cascade"
        string author
        string content
    }
    Answer {
        string id PK "uuid"
        string questionId FK
        string author
        string role "atelier | community"
    }

    Order {
        string id PK "app-generated"
        string email "logical ref to User.email"
        string status "Ordered..Refunded, indexed"
        float total
        json orderItems
        string items "text"
        datetime date "desc-indexed"
        string couponCode "indexed"
    }
    OrderItem {
        string id PK
        string orderId FK "on delete cascade"
        int productId FK "nullable, on delete set null"
        int quantity
        float unitPrice
        float totalPrice
        string sku
        bool isFreeGift
    }
    Payment {
        string id PK
        string orderId FK "on delete cascade"
        string method
        string provider "Stripe | Manual"
        string status
        float amount
        string stripeSessionId
        datetime paidAt
    }

    StoreSetting {
        string id PK "store-config-default"
        string storeName
        string currencySymbol
        json translations
        json themeSettings
    }
    Coupon {
        string id PK "uuid"
        string code UK "unique, indexed"
        string discountType
        float value
    }
    ShippingZone {
        string id PK "uuid"
        string regionName "indexed"
        float taxRate
        float shippingCharge
    }
    StoreOutlet {
        string id PK "uuid"
        string name
        string city
        float lat
        float lng
    }
    CustomPaymentMethod {
        string id PK "uuid"
        string name
        string accountInfo
        string instructions
    }
    BlogPost {
        string id PK "app-generated"
        string title
        string excerpt
        string content
        json translations
        string category
    }
    HeroSlide {
        string id PK "uuid"
        string type "image | video"
        string mediaUrl
        string title
    }
    Lookbook {
        string id PK "uuid"
        string title
        string image
        json productIds "shoppable links"
        json translations
    }
    UgcPost {
        string id PK "uuid"
        string username
        string image
        int likes
        int productId FK "on delete cascade"
    }
    Testimonial {
        string id PK "uuid"
        string name
        string quote
        float rating
    }
    PressLogo {
        string id PK "uuid"
        string name
        string logoUrl
        int order
    }
    Faq {
        string id PK "uuid"
        string question
        string answer
        json translations
    }
    NewsletterSubscriber {
        string id PK "uuid"
        string email UK "unique"
    }
    Waitlist {
        string id PK "uuid"
        int productId FK "on delete cascade"
        string email
        string status
    }
    ContactMessage {
        string id PK "uuid"
        string name
        string email
        string subject
        string message
    }
```

## Indexing summary

- Foreign-key and lookup columns are indexed: `User(role)`, `User(status)`, `Address(userId)`, `Order(email, status, date desc, couponCode)`, `Product(category, price, rating, flags)`, `Review/Question/OrderItem(productId, orderId)`, `Session/VerificationToken` unique keys.
- `Order` carries six indexes tuned for the admin orders tab: `email`, `status`, `date (desc)`, `(email, status)`, `(status, date desc)` and `couponCode`.
- Catalog search uses PostgreSQL trigram indexes (`pg_trgm`): GIN indexes on `Product(title)`, `Product(sku)`, `Product(category)` and `Product(details)` accelerate `ILIKE` lookups.
