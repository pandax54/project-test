# Task 4.0: User Entity, Migration & CRUD Service

## Overview

Create the `User` TypeORM entity, generate the initial database migration to create the `user` table, and implement a `UserService` with full CRUD operations (create, findById, findByEmail, findByFirebaseId, update, delete).

<vision>
### What are we building?

The first (and only) database entity and its service layer. This establishes the pattern for how all future entities, migrations, and services will be structured.

### Why are we building it?

The User entity is required for authentication (Tasks 5–6) and user management (Task 7). It's also the reference implementation that shows developers how to create entities, run migrations, and write services in this project.

### How does it connect to everything else?

- Uses `AppDataSource` from Task 2.0 to get the User repository
- Used by `AuthService` (Task 6.0) to create/find users during register/login
- Used by `UserController` (Task 7.0) to expose CRUD endpoints
- Migration must run before the server can operate on user data

### What does success look like?

- Migration creates the `user` table with all fields and indexes
- `UserService` can create, read, update, and delete users
- Unique constraints on `email` and `firebaseId` are enforced
- All CRUD methods are tested
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-2.3: User entity with fields: `id` (UUID, PK), `name` (string), `email` (string, unique), `firebaseId` (string, unique), `createdAt` (timestamp), `updatedAt` (timestamp)
- FR-2.4: TypeORM migrations for schema management; initial migration creates `user` table
- FR-2.5: Basic CRUD operations: create, read by ID, read by email, update, delete
</requirements>

## Implementation Details

See **techspec.md** sections: "Implementation Design > Data Models" (User entity) and "Implementation Design > Key Interfaces" (UserService interface).

<foundation>
### Data Model

#### Entities

```
Entity: User (table: user)
- id: uuid (required) - Primary key, auto-generated UUID
- name: varchar(255) (required) - User's display name
- email: varchar(255) (required) - Unique email address
- firebaseId: varchar(255) (required) - Unique Firebase UID
- createdAt: timestamp (required) - Auto-set on creation
- updatedAt: timestamp (required) - Auto-updated on modification
- indexes: unique on email, unique on firebaseId
- relationships: none (standalone entity)
```

#### Migrations

- Initial migration: `CreateUserTable` — creates the `user` table with all columns, UUID PK, and unique indexes on `email` and `firebaseId`
- Generated via: `npm run typeorm:migration:generate --name=CreateUserTable`

#### Seed Data

No seed data required.

### Dependencies

#### Requires (inputs)

- Task 2.0: `AppDataSource` initialized and connected
- PostgreSQL running (via Docker Compose from Task 2.0)
- Migration run before first use: `npm run typeorm:migration:run`

#### Provides (outputs)

- `src/entities/user.entity.ts` — TypeORM User entity class
- `src/services/user.service.ts` — UserService with CRUD methods
- `src/migrations/<timestamp>-CreateUserTable.ts` — initial migration
- User repository accessible via `AppDataSource.getRepository(User)`

#### Third-party integrations

None.
</foundation>

<implementation>
## Core Behavior

**`src/entities/user.entity.ts`:**
- Class decorated with `@Entity()`
- `id`: `@PrimaryGeneratedColumn("uuid")`
- `name`: `@Column({ type: "varchar", length: 255 })`
- `email`: `@Column({ type: "varchar", length: 255, unique: true })`
- `firebaseId`: `@Column({ type: "varchar", length: 255, unique: true })`
- `createdAt`: `@CreateDateColumn()`
- `updatedAt`: `@UpdateDateColumn()`

**`src/services/user.service.ts`:**

Methods (all use `AppDataSource.getRepository(User)`):

1. `createUser({ name, email, firebaseId })` — creates and saves a new User; returns the created User
2. `findUserById(id)` — finds by UUID; returns `User | null`
3. `findUserByEmail(email)` — finds by email; returns `User | null`
4. `findUserByFirebaseId(firebaseId)` — finds by Firebase UID; returns `User | null`
5. `updateUser(id, { name })` — finds by ID, updates fields, saves; throws `NotFoundError` if not found
6. `deleteUser(id)` — finds by ID, removes; throws `NotFoundError` if not found

**Input types:**

```typescript
interface CreateUserInput {
  name: string;
  email: string;
  firebaseId: string;
}

interface UpdateUserInput {
  name?: string;
}
```

## Edge Cases

- `createUser` with duplicate email: TypeORM throws unique constraint violation — catch and throw `BusinessRuleError` with code `"EMAIL_ALREADY_EXISTS"`
- `createUser` with duplicate firebaseId: same pattern — `"FIREBASE_ID_ALREADY_EXISTS"`
- `findUserById` with non-existent UUID: returns `null` (not an error)
- `updateUser` with non-existent ID: throws `NotFoundError`
- `deleteUser` with non-existent ID: throws `NotFoundError`
</implementation>

<constraints>
## Must Have
- UUID primary keys (never auto-increment)
- Unique constraints on `email` and `firebaseId`
- `synchronize: false` — entity changes go through migrations only
- Service methods use `getRepository(User)` pattern
- All methods are async and return Promises
- Error handling: catch DB constraint violations and throw domain errors

## Must NOT Have
- No `synchronize: true`
- No raw SQL queries in the service — use TypeORM repository methods
- No business logic beyond CRUD in this service (auth logic is in Task 6.0)

## Follow Existing Patterns From
- `.claude/rules/node.md` — TypeORM entities, repository pattern, select only needed fields
- `.claude/rules/code-standards.md` — function naming (verb-first), PascalCase for classes
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] Migration is generated (not hand-written) and creates the correct table schema
- [ ] Migration is reversible (`down` method drops the table)
- [ ] Unique constraints exist on `email` and `firebaseId` columns
- [ ] No N+1 queries — simple single-entity CRUD

## Ready to Ship

- [ ] `npm run typeorm:migration:run` creates the `user` table
- [ ] `npm run typeorm:migration:revert` drops it cleanly
- [ ] All CRUD operations work correctly via service methods
- [ ] Duplicate email/firebaseId throws a meaningful domain error
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should `deleteUser` be a soft delete (set a `deletedAt` flag) or a hard delete?
- [ ] Should `updateUser` support updating `email` or only `name`?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- TypeORM entities: https://typeorm.io/entities
- TypeORM migrations: https://typeorm.io/migrations

## Codebase Location

- Feature path: `src/entities/`, `src/services/`, `src/migrations/`
- Related code: `src/config/database.ts` (Task 2.0), `src/errors/app-error.ts` (Task 3.0)
</context>

## Subtasks

- [ ] 4.1 Create `src/entities/user.entity.ts` with all fields and decorators
- [ ] 4.2 Generate the initial migration: `npm run typeorm:migration:generate --name=CreateUserTable`
- [ ] 4.3 Run the migration: `npm run typeorm:migration:run`
- [ ] 4.4 Create input types (`CreateUserInput`, `UpdateUserInput`) in `src/types/` or co-located
- [ ] 4.5 Create `src/services/user.service.ts` with all CRUD methods
- [ ] 4.6 Write and run tests

## Success Criteria

- Migration runs successfully and creates the `user` table with correct schema
- Migration reverts cleanly
- `createUser` stores a user and returns it with a UUID
- `findUserById`, `findUserByEmail`, `findUserByFirebaseId` return correct results
- `updateUser` modifies the user and updates `updatedAt`
- `deleteUser` removes the user from the database
- Duplicate email/firebaseId returns a domain error, not a raw DB error

## Task Tests

- [ ] Unit test: `createUser` saves and returns a user with all fields
- [ ] Unit test: `createUser` with duplicate email throws `BusinessRuleError("EMAIL_ALREADY_EXISTS")`
- [ ] Unit test: `createUser` with duplicate firebaseId throws `BusinessRuleError("FIREBASE_ID_ALREADY_EXISTS")`
- [ ] Unit test: `findUserById` returns user when found, `null` when not
- [ ] Unit test: `findUserByEmail` returns user when found, `null` when not
- [ ] Unit test: `findUserByFirebaseId` returns user when found, `null` when not
- [ ] Unit test: `updateUser` updates name and `updatedAt`
- [ ] Unit test: `updateUser` with non-existent ID throws `NotFoundError`
- [ ] Unit test: `deleteUser` removes the user
- [ ] Unit test: `deleteUser` with non-existent ID throws `NotFoundError`
- [ ] Integration test: full CRUD cycle against real PostgreSQL

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `src/entities/user.entity.ts`
- `src/services/user.service.ts`
- `src/services/user.service.test.ts`
- `src/migrations/<timestamp>-CreateUserTable.ts`
- `src/errors/app-error.ts` (from Task 3.0)
- `src/config/database.ts` (from Task 2.0)
