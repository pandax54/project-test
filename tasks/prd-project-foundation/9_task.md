# Task 9.0: Vitest Configuration & Test Suite

## Overview

Configure Vitest with TypeScript support, set up coverage thresholds, create npm test scripts, and write the full test suite: unit tests for services and integration tests for all API endpoints.

<vision>
### What are we building?

The complete testing infrastructure and the initial test suite covering all functionality built in Tasks 1–8. This ensures the foundation is reliable and gives developers a working example of how to write tests in this project.

### Why are we building it?

Tests validate that the foundation works correctly and won't regress. The Vitest configuration and example tests establish the testing patterns for all future feature development.

### How does it connect to everything else?

- Tests import `app` from `src/app.ts` (Task 3.0) for integration tests via `app.callback()`
- Tests mock Firebase Admin SDK and TypeORM repositories for unit tests
- Tests use the `AppDataSource` for integration tests against the Docker PostgreSQL
- Coverage thresholds enforce quality on all new code

### What does success look like?

- `npm test` runs all tests and passes
- `npm run test:coverage` shows ≥80% coverage on branches, functions, lines, statements
- Unit tests cover services (UserService, AuthService) and utilities (error classes, config validation)
- Integration tests cover all API endpoints (health, auth, user CRUD)
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-8.1: Vitest configured with TypeScript support
- FR-8.2: `npm test` → `vitest run`; `npm run test:watch` → `vitest`; `npm run test:coverage` → `vitest run --coverage`
- FR-8.3: Coverage thresholds at 80% for branches, functions, lines, statements
- FR-8.4: At least one example test exists to validate the setup
</requirements>

## Implementation Details

See **techspec.md** sections: "Testing Approach" (unit, integration, example test).

<foundation>
### Data Model

No entities.

#### Migrations

None.

#### Seed Data

None — tests create their own data.

### Dependencies

#### Requires (inputs)

- All previous tasks (1.0–8.0) completed
- Docker PostgreSQL running for integration tests
- `vitest` and `@vitest/coverage-v8` installed (from Task 1.0)
- `supertest` installed (from Task 1.0)

#### Provides (outputs)

- `vitest.config.ts` — Vitest configuration
- Co-located test files: `*.test.ts` next to source files
- npm scripts: `test`, `test:watch`, `test:coverage`
- Full test suite with unit and integration tests

#### Third-party integrations

None (Firebase mocked in tests).
</foundation>

<implementation>
## Core Behavior

**`vitest.config.ts`:**
```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
    include: ["src/**/*.test.ts"],
  },
});
```

**Test file organization (co-located):**
- `src/config/env.test.ts`
- `src/services/user.service.test.ts`
- `src/services/auth.service.test.ts`
- `src/middlewares/error-handler.middleware.test.ts`
- `src/middlewares/auth.middleware.test.ts`
- `src/controllers/health.controller.test.ts` (integration)
- `src/controllers/auth.controller.test.ts` (integration)
- `src/controllers/user.controller.test.ts` (integration)

**Mocking strategy:**
- Mock `firebase-admin` auth: `vi.mock("firebase-admin")` → mock `verifyIdToken`, `getUser`
- Mock TypeORM repository for unit tests: `vi.mock()` the repository's `find`, `findOne`, `save`, `remove` methods
- For integration tests: use real PostgreSQL (Docker) with test data created/cleaned per test

**Integration test pattern:**
```typescript
import request from "supertest";
import { app } from "../app";

describe("GET /health", () => {
  it("should return 200 with ok status", async () => {
    const response = await request(app.callback()).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: "ok" } });
  });
});
```

**Test lifecycle:**
- `beforeAll`: initialize DataSource (for integration tests)
- `afterEach`: clean up test data, `vi.restoreAllMocks()`
- `afterAll`: destroy DataSource

## Edge Cases

- Tests must not depend on each other — each test sets up its own data
- Integration tests must handle the case where DB is not available (skip gracefully or fail with a clear message)
- Mock cleanup is critical — forgotten mocks leak between tests
</implementation>

<constraints>
## Must Have
- Co-located test files (next to source)
- AAA pattern (Arrange → Act → Assert)
- One behavior per test
- 80% coverage thresholds
- Mock only external boundaries (Firebase, DB)
- Clean up after every test

## Must NOT Have
- No dependencies between tests
- No mocking of the code under test
- No skipped or disabled tests without a comment explaining why
- No `console.log` in tests — use Vitest's built-in output

## Follow Existing Patterns From
- `.claude/rules/tests.md` — Vitest, AAA, co-located, coverage thresholds, mocking rules
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] All tests pass on a fresh run
- [ ] No test depends on another test's state
- [ ] Mocks are restored after every test

## Ready to Ship

- [ ] `npm test` passes all tests
- [ ] `npm run test:coverage` meets 80% thresholds
- [ ] Unit tests cover services and utilities
- [ ] Integration tests cover all endpoints
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should integration tests use the same PostgreSQL database as development, or a separate test database?
- [ ] Should we add a `test:integration` script that only runs integration tests?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- Vitest docs: https://vitest.dev
- Supertest docs: https://github.com/ladjs/supertest

## Codebase Location

- Feature path: `vitest.config.ts` (root), `src/**/*.test.ts`
- Related code: all source files from Tasks 1–8
</context>

## Subtasks

- [ ] 9.1 Create `vitest.config.ts` with TypeScript support and coverage thresholds
- [ ] 9.2 Verify npm scripts (`test`, `test:watch`, `test:coverage`) work
- [ ] 9.3 Write unit tests for `src/config/env.ts` (valid config, missing vars, invalid values)
- [ ] 9.4 Write unit tests for `src/errors/app-error.ts` (error classes)
- [ ] 9.5 Write unit tests for `src/services/user.service.ts` (all CRUD methods, edge cases)
- [ ] 9.6 Write unit tests for `src/services/auth.service.ts` (register, login, edge cases)
- [ ] 9.7 Write unit tests for `src/middlewares/auth.middleware.ts` (valid/invalid/missing token)
- [ ] 9.8 Write unit tests for `src/middlewares/error-handler.middleware.ts`
- [ ] 9.9 Write integration tests for health, auth, and user endpoints
- [ ] 9.10 Run `npm run test:coverage` and verify ≥80% thresholds met

## Success Criteria

- `npm test` runs and all tests pass
- `npm run test:coverage` reports ≥80% on all metrics
- Every service method has at least one test for the happy path and one for error cases
- Every endpoint has at least one integration test for success and one for failure
- Tests are co-located next to their source files

## Task Tests

This task IS the test suite. The success criteria above define completion.

**Full test inventory:**

### Unit Tests
- [ ] `env.test.ts` — valid config, missing PORT, invalid PORT, NODE_ENV default
- [ ] `app-error.test.ts` — AppError, NotFoundError, BusinessRuleError, UnauthorizedError properties
- [ ] `user.service.test.ts` — create, findById, findByEmail, findByFirebaseId, update, delete, duplicate handling
- [ ] `auth.service.test.ts` — registerUser success, duplicate registration, loginUser success, user not found
- [ ] `auth.middleware.test.ts` — valid token, missing header, invalid scheme, failed verification
- [ ] `error-handler.middleware.test.ts` — AppError → correct envelope, unknown error → 500

### Integration Tests
- [ ] `GET /health` → 200 when DB connected
- [ ] `GET /health` → 503 when DB down
- [ ] `POST /auth/register` → 200 with valid token and name
- [ ] `POST /auth/register` → 400 with missing fields
- [ ] `POST /auth/register` → 422 with duplicate user
- [ ] `POST /auth/login` → 200 with valid token
- [ ] `POST /auth/login` → 404 with unregistered user
- [ ] `GET /users/:id` → 200 authenticated
- [ ] `GET /users/:id` → 401 unauthenticated
- [ ] `GET /users/:id` → 404 non-existent
- [ ] `PUT /users/:id` → 200 with valid update
- [ ] `DELETE /users/:id` → 200

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `vitest.config.ts`
- `src/config/env.test.ts`
- `src/errors/app-error.test.ts`
- `src/services/user.service.test.ts`
- `src/services/auth.service.test.ts`
- `src/middlewares/auth.middleware.test.ts`
- `src/middlewares/error-handler.middleware.test.ts`
- `src/controllers/health.controller.test.ts`
- `src/controllers/auth.controller.test.ts`
- `src/controllers/user.controller.test.ts`
