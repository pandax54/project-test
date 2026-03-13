# Technical Specification: Project Foundation

## Executive Summary

This tech spec defines the architecture and implementation design for the Enhanced Games backend foundation. The system uses Koa as the HTTP framework, TypeORM with PostgreSQL for persistence, Firebase Admin SDK for authentication (with the official Firebase Auth Emulator for local development), and Pino for structured logging. The project follows a by-layer folder structure with strict TypeScript, Zod-validated environment config, and Vitest for testing. The backend acts as a token-verifying API — the iOS app handles Firebase sign-in via the Client SDK and sends ID tokens to the backend for verification.

## System Architecture

### Component Overview

```
iOS App (Firebase Client SDK)
    │
    ▼  HTTP + Bearer token
┌─────────────────────────────────────────────┐
│  Koa Server                                 │
│  ┌────────────┐  ┌───────────────────────┐  │
│  │ Middleware  │  │ Routes                │  │
│  │ - error    │  │ /health               │  │
│  │ - logging  │  │ /auth/register        │  │
│  │ - auth     │  │ /auth/login           │  │
│  │ - bodyparse│  │ /users/:id            │  │
│  └────────────┘  └───────────────────────┘  │
│         │               │                   │
│  ┌──────▼───────┐ ┌─────▼──────────┐       │
│  │ Controllers  │ │ Services       │       │
│  │ (req/res)    │─▶│ (business)     │       │
│  └──────────────┘ └───────┬────────┘       │
│                           │                 │
│  ┌────────────────────────▼──────────────┐  │
│  │ Firebase Admin SDK  │  TypeORM (User) │  │
│  └─────────┬───────────┴────────┬────────┘  │
└────────────┼────────────────────┼───────────┘
             ▼                    ▼
     Firebase Auth          PostgreSQL
     (or Emulator)
```

**Data flow:** Request → error-handler middleware → koa-pino-logger → koa-bodyparser → auth middleware (protected routes) → router → controller → service → database/Firebase → response.

**Key components:**

| Component | Responsibility |
|---|---|
| `config/` | Environment validation (Zod), DataSource, Firebase init, Pino logger |
| `middlewares/` | Error handler, auth token verification, request logging |
| `controllers/` | Parse request, call service, format response envelope |
| `services/` | Business logic: user CRUD, auth orchestration |
| `entities/` | TypeORM entity definitions |
| `routes/` | Koa Router definitions mapping paths to controllers |
| `errors/` | Custom domain error classes |
| `types/` | Shared TypeScript interfaces and type definitions |

## Implementation Design

### Key Interfaces

```typescript
// types/auth.ts
interface AuthenticatedState {
  user: {
    uid: string;
    email: string;
    userId: string;
  };
}

// types/response.ts
interface ApiResponse<T> {
  data: T;
  meta?: { page: number; perPage: number; total: number };
}

interface ApiError {
  error: { code: string; message: string };
}
```

```typescript
// services/auth.service.ts
interface AuthService {
  registerUser(idToken: string, name: string): Promise<UserResponse>;
  loginUser(idToken: string): Promise<UserResponse>;
  verifyToken(idToken: string): Promise<DecodedIdToken>;
}

// services/user.service.ts
interface UserService {
  createUser(data: CreateUserInput): Promise<User>;
  findUserById(id: string): Promise<User | null>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserByFirebaseId(firebaseId: string): Promise<User | null>;
  updateUser(id: string, data: UpdateUserInput): Promise<User>;
  deleteUser(id: string): Promise<void>;
}
```

### Data Models

```typescript
// entities/user.entity.ts
@Entity()
class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 255, unique: true })
  email: string;

  @Column({ type: "varchar", length: 255, unique: true })
  firebaseId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

**Request/response types:**

```typescript
// Register: POST /auth/register
// Request: { idToken: string, name: string }
// Response: { data: { id, name, email, createdAt } }

// Login: POST /auth/login
// Request: { idToken: string }
// Response: { data: { id, name, email, createdAt } }
```

### API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Returns server and DB status |
| `POST` | `/auth/register` | No | Verify Firebase ID token, create local User |
| `POST` | `/auth/login` | No | Verify Firebase ID token, return existing User |
| `GET` | `/users/:id` | Yes | Get user by ID |
| `PUT` | `/users/:id` | Yes | Update user |
| `DELETE` | `/users/:id` | Yes | Delete user |

**Auth flow (Admin SDK only):**

1. iOS app signs in with Firebase Client SDK → receives ID token
2. iOS app sends `POST /auth/register` with `{ idToken, name }`
3. Backend calls `admin.auth().verifyIdToken(idToken)` → extracts `uid` and `email`
4. Backend creates a User record in PostgreSQL with `firebaseId = uid`
5. Returns user data in the standard envelope

For login: same flow but looks up existing User by `firebaseId` instead of creating.

### Request Validation

Zod schemas for each endpoint:

```typescript
const registerSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().min(1).max(255),
});

const loginSchema = z.object({
  idToken: z.string().min(1),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(255).optional(),
});
```

Validation errors return `400` with `result.error.flatten().fieldErrors`.

### Error Handling

Custom error classes for domain errors:

```typescript
// errors/app-error.ts
class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number
  ) { super(message); }
}

class NotFoundError extends AppError { /* 404 */ }
class BusinessRuleError extends AppError { /* 422 */ }
class UnauthorizedError extends AppError { /* 401 */ }
```

The error-handler middleware catches `AppError` subclasses and maps them to the `{ error: { code, message } }` envelope. Unknown errors log the full stack and return `500`.

## Integration Points

### Firebase Admin SDK

- Initialize with service account credentials via `GOOGLE_APPLICATION_CREDENTIALS` env var or inline config
- `admin.auth().verifyIdToken(token)` for token verification
- `admin.auth().getUser(uid)` for user lookup when needed
- For local dev: set `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` — the Admin SDK auto-detects this and routes to the emulator
- Emulator started via `firebase emulators:start --only auth`

### TypeORM + PostgreSQL

- `DataSource` configured in `config/database.ts`, exported as a singleton
- Connection initialized in `index.ts` before Koa starts listening
- Migrations run via CLI: `npx typeorm-ts-node-commonjs migration:run -d src/config/database.ts`
- Migration generation: `npx typeorm-ts-node-commonjs migration:generate src/migrations/<name> -d src/config/database.ts`

### Docker Compose (local)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    ports:
      - "${DB_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

## Testing Approach

### Unit Tests

- **What to test:** Services (user CRUD logic, auth orchestration), error classes, config validation, Zod schemas
- **Mocking:** Mock TypeORM repositories via `vi.mock()`, mock `admin.auth()` methods
- **Co-located:** `auth.service.test.ts` next to `auth.service.ts`
- **Pattern:** AAA (Arrange → Act → Assert), one behavior per test

### Integration Tests

- **What to test:** Health check endpoint (full request cycle), auth endpoints with mocked Firebase
- **Setup:** Use `supertest`-style approach with Koa app instance (via `app.callback()`)
- **Database:** Test against a separate PostgreSQL database (or use the Docker one with test-specific schema)
- **Teardown:** Clean up test data after each test; `vi.restoreAllMocks()` in `afterEach`

### Example Test (health check)

```typescript
import { describe, it, expect } from "vitest";

describe("GET /health", () => {
  it("should return 200 with ok status when database is connected", async () => {
    const response = await request(app.callback()).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: "ok" } });
  });
});
```

## Development Sequencing

### Build Order

1. **Environment config + logger** — Everything depends on validated config and logging. Zod schema, Pino setup, `.env.example`.
2. **Docker Compose + database connection** — PostgreSQL container, TypeORM DataSource, connection verification on startup.
3. **Koa server + middlewares** — Error handler, request logging, body parser, health check endpoint.
4. **User entity + migration + service** — TypeORM entity, initial migration, CRUD service.
5. **Firebase Admin SDK + auth middleware** — Firebase init, token verification, `ctx.state.user` population.
6. **Auth endpoints (register/login)** — Controllers, routes, Zod validation, auth service orchestration.
7. **Firebase Auth Emulator setup** — `firebase.json`, emulator config, dev scripts.
8. **User CRUD endpoints** — Protected routes for user management.
9. **Vitest configuration + tests** — Config, coverage thresholds, health check test, auth service tests.

### Technical Dependencies

| Dependency | Required For |
|---|---|
| Docker + Docker Compose | Local PostgreSQL |
| Node.js 20+ | Runtime |
| Java 11+ | Firebase Auth Emulator |
| Firebase CLI | `firebase emulators:start` |
| `reflect-metadata` | TypeORM decorator support |

## Monitoring and Observability

### Logging Strategy

| Level | Usage |
|---|---|
| `debug` | Query durations, config values loaded (dev only) |
| `info` | Server started, DB connected, user created/updated |
| `warn` | Invalid token received, deprecated endpoint hit |
| `error` | DB connection failed, unhandled errors, Firebase errors |

**Pino config:**

```typescript
const logger = pino({
  level: config.NODE_ENV === "production" ? "info" : "debug",
  transport: config.NODE_ENV !== "production"
    ? { target: "pino-pretty" }
    : undefined,
  redact: ["req.headers.authorization", "*.password", "*.token", "*.email"],
});
```

- HTTP logging: `koa-pino-logger` auto-logs method, URL, status, response time
- Child loggers: `logger.child({ requestId })` for request-scoped context
- Errors: `logger.error({ err, userId }, "Failed to create user")`

## Technical Considerations

### Key Decisions

| Decision | Rationale | Alternative Rejected |
|---|---|---|
| Admin SDK only (no Client SDK on backend) | Standard for mobile apps; iOS handles sign-in, backend only verifies tokens | Client+Admin SDK — unnecessary coupling, backend shouldn't manage passwords |
| Firebase Auth Emulator over custom mock | Official tool with high fidelity; Admin SDK auto-detects via env var | Custom in-memory mock — lower fidelity, maintenance burden |
| By-layer folder structure | Simple and clear for a foundation project; easy to navigate | By-feature — premature for a greenfield project with one entity |
| TypeORM with explicit migrations | Schema changes are tracked and reviewable; `synchronize: false` in all envs | `synchronize: true` — dangerous, no migration history |
| `tsx watch` for dev hot-reload | Fast TypeScript execution, no compilation step | `ts-node-dev` — slower, `nodemon` — requires separate config |
| UUID primary keys | Prevents ID enumeration, safe for external exposure | Auto-increment — predictable, leaks record count |

### Known Risks

| Risk | Mitigation |
|---|---|
| Firebase Emulator requires Java — may surprise devs | Document in README; include a check script in `npm run dev` |
| TypeORM CLI requires a separate DataSource file | Create `src/config/database.ts` that exports the DataSource for both app and CLI |
| `reflect-metadata` must be imported before any entity | Import at the top of `src/index.ts` entry point |

### Standards Compliance

All applicable rules from `.claude/rules/`:

- **code-standards.md** — Naming (camelCase, PascalCase, kebab-case files), function design (verb-first, max 3 params, max 50 lines), `const` over `let`, no `any`
- **http.md** — Koa + @koa/router, Zod validation with `400` + `fieldErrors`, consistent status codes, JSON envelope
- **logging.md** — Pino only, data-first syntax, `err` property for errors, `redact` for sensitive fields, no `console.log`
- **node.md** — TypeScript strict, npm only, `import`/`export`, TypeORM + PostgreSQL, Firebase Auth, Zod-validated env config, Docker multi-stage (future)
- **tests.md** — Vitest, co-located test files, AAA pattern, 80% coverage thresholds, mock only external boundaries

### Relevant and Dependent Files

**New files to create:**

```
├── .env.example
├── docker-compose.yml
├── firebase.json
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── index.ts
    ├── app.ts
    ├── config/
    │   ├── env.ts
    │   ├── database.ts
    │   ├── firebase.ts
    │   └── logger.ts
    ├── controllers/
    │   ├── health.controller.ts
    │   ├── auth.controller.ts
    │   └── user.controller.ts
    ├── entities/
    │   └── user.entity.ts
    ├── errors/
    │   └── app-error.ts
    ├── middlewares/
    │   ├── error-handler.middleware.ts
    │   └── auth.middleware.ts
    ├── migrations/
    │   └── <timestamp>-create-user-table.ts
    ├── routes/
    │   ├── health.routes.ts
    │   ├── auth.routes.ts
    │   └── user.routes.ts
    ├── services/
    │   ├── auth.service.ts
    │   ├── auth.service.test.ts
    │   ├── user.service.ts
    │   └── user.service.test.ts
    └── types/
        ├── auth.ts
        └── response.ts
```

**Existing files referenced:** `.claude/rules/*` (coding standards applied throughout)
