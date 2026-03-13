# Task 2.0: Docker Compose & Database Connection

## Overview

Set up Docker Compose with a PostgreSQL container for local development and configure TypeORM `DataSource` to connect to it. Verify the connection on startup with proper logging.

<vision>
### What are we building?

A local PostgreSQL database provisioned via Docker Compose, and a TypeORM `DataSource` configuration that connects to it. The DataSource is a singleton used by the entire application and by the TypeORM CLI for migrations.

### Why are we building it?

Every feature needs a database. Developers should be able to run `docker compose up -d` and have a working PostgreSQL instance without manual installation or configuration.

### How does it connect to everything else?

- Imports `config` from Task 1.0 for `DATABASE_URL`
- Imports `logger` from Task 1.0 for connection logging
- The `DataSource` is used by Task 4.0 (User entity/migrations), Task 3.0 (health check), and all services

### What does success look like?

- `docker compose up -d` starts a PostgreSQL container
- The application connects to PostgreSQL on startup and logs success
- If the database is unreachable, the application logs the error and exits
- `npx typeorm-ts-node-commonjs` CLI commands work with the DataSource config
</vision>

<critical>Read the prd.md and techspec.md files in this folder; if you do not read these files, your task will be invalidated</critical>

<requirements>
- FR-7.1: `docker-compose.yml` provisions a PostgreSQL container with persistent volume
- FR-7.2: PostgreSQL container uses configurable credentials via `.env`
- FR-7.3: `.env.example` updated with database variables
- FR-7.4: Setup should be easily extendable for future app container
- FR-2.1: TypeORM connects to PostgreSQL using environment-configured credentials
- FR-2.2: Connection success is logged on startup; failure logs error and exits
</requirements>

## Implementation Details

See **techspec.md** sections: "Integration Points > TypeORM + PostgreSQL" and "Integration Points > Docker Compose (local)".

<foundation>
### Data Model

#### Entities

No entities in this task (User entity is Task 4.0).

#### Migrations

No migrations in this task. The DataSource config must point to `src/migrations/*.ts` for future use.

#### Seed Data

No seed data.

### Dependencies

#### Requires (inputs)

- Task 1.0 completed (package.json, config, logger)
- Docker and Docker Compose installed locally
- `DATABASE_URL` env var configured

#### Provides (outputs)

- `docker-compose.yml` with PostgreSQL service
- `src/config/database.ts` — TypeORM `DataSource` singleton, exported for both app and CLI
- Updated `.env.example` with `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`
- npm scripts for TypeORM CLI: `typeorm:migration:generate`, `typeorm:migration:run`

#### Third-party integrations

- PostgreSQL 16 (via Docker image `postgres:16-alpine`)
- TypeORM + `pg` driver
</foundation>

<implementation>
## Core Behavior

**`docker-compose.yml`:**
- Service `postgres` using `postgres:16-alpine`
- Environment vars from `.env`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- Port mapping: `${DB_PORT:-5432}:5432`
- Named volume `pgdata` for persistence

**`src/config/database.ts`:**
1. Import `DataSource` from `typeorm` and `config` from `./env`
2. Create and export a `DataSource` instance with:
   - `type: "postgres"`
   - `url: config.DATABASE_URL`
   - `entities: [__dirname + "/../entities/*.ts"]` (or explicit entity imports)
   - `migrations: [__dirname + "/../migrations/*.ts"]`
   - `synchronize: false` (always — migrations only)
   - `logging: config.NODE_ENV === "development"`
3. Export as default for CLI usage

**Startup sequence (in `src/index.ts`):**
1. Import `reflect-metadata` at the very top
2. Import `AppDataSource` from `config/database`
3. Call `AppDataSource.initialize()`
4. On success: `logger.info("Database connection established")`
5. On failure: `logger.error({ err }, "Database connection failed")` then `process.exit(1)`

**npm scripts to add:**
- `"typeorm": "typeorm-ts-node-commonjs"`
- `"typeorm:migration:generate": "npm run typeorm -- migration:generate src/migrations/$npm_config_name -d src/config/database.ts"`
- `"typeorm:migration:run": "npm run typeorm -- migration:run -d src/config/database.ts"`
- `"typeorm:migration:revert": "npm run typeorm -- migration:revert -d src/config/database.ts"`

## Edge Cases

- Docker not running: `docker compose up` fails with a clear Docker error
- PostgreSQL port already in use: Docker logs the conflict; developer changes `DB_PORT`
- Wrong credentials in `.env`: TypeORM logs auth error and process exits
- `DATABASE_URL` malformed: TypeORM throws a parse error, caught and logged
</implementation>

<constraints>
## Must Have
- `synchronize: false` in all environments — migrations only
- `reflect-metadata` imported before any TypeORM entity
- DataSource file works for both app runtime and CLI (`npx typeorm-ts-node-commonjs`)
- Persistent volume for PostgreSQL data

## Must NOT Have
- No `synchronize: true` — ever
- No hardcoded database credentials in code
- No `.env` file committed to git (only `.env.example`)

## Follow Existing Patterns From
- `.claude/rules/node.md` — TypeORM + PostgreSQL, migrations
- `.claude/rules/logging.md` — data-first logging syntax
</constraints>

<quality_gates>

## No Gaping Problems

- [ ] `synchronize` is `false` in the DataSource config
- [ ] Database credentials come from environment variables only
- [ ] Connection failure causes a graceful exit with a logged error

## Ready to Ship

- [ ] `docker compose up -d` starts PostgreSQL successfully
- [ ] Application connects to the database and logs success
- [ ] TypeORM CLI commands (`migration:run`, `migration:generate`) work
- [ ] `npx tsc --noEmit` passes
</quality_gates>

<questions>
## Clarify Before Starting

> If any of the following are unclear or missing, **ASK before implementing**. Do not assume or invent solutions.

- [ ] Should `DATABASE_URL` be constructed from individual vars (`DB_HOST`, `DB_PORT`, etc.) or provided as a single connection string?
- [ ] Is `postgres:16-alpine` the correct image version?
</questions>

<context>
## Reference Materials
- PRD: `tasks/prd-project-foundation/prd.md`
- Tech Spec: `tasks/prd-project-foundation/techspec.md`
- TypeORM DataSource docs: https://typeorm.io/data-source
- Docker Compose docs: https://docs.docker.com/compose/

## Codebase Location

- Feature path: `docker-compose.yml` (root), `src/config/database.ts`
- Related code: `src/config/env.ts` (Task 1.0)
</context>

## Subtasks

- [ ] 2.1 Create `docker-compose.yml` with PostgreSQL service and persistent volume
- [ ] 2.2 Update `.env.example` with database variables
- [ ] 2.3 Create `src/config/database.ts` with TypeORM `DataSource` configuration
- [ ] 2.4 Update `src/index.ts` to import `reflect-metadata` and initialize the DataSource on startup
- [ ] 2.5 Add TypeORM CLI npm scripts to `package.json`
- [ ] 2.6 Verify: `docker compose up -d`, then run the app and confirm DB connection log
- [ ] 2.7 Write and run tests

## Success Criteria

- `docker compose up -d` provisions PostgreSQL without errors
- Application starts, connects to DB, and logs `"Database connection established"`
- Stopping PostgreSQL causes application to log error and exit
- `npx tsc --noEmit` passes
- TypeORM CLI migration commands are functional

## Task Tests

- [ ] Unit test: `database.ts` — DataSource is created with correct config values from env
- [ ] Unit test: `database.ts` — `synchronize` is always `false`
- [ ] Integration test: application startup connects to PostgreSQL successfully (requires Docker)
- [ ] Integration test: application startup exits gracefully when database is unreachable

<critical>ALWAYS CREATE AND RUN THE TASK TESTS BEFORE CONSIDERING IT COMPLETE</critical>

## Relevant Files

- `docker-compose.yml`
- `.env.example`
- `src/config/database.ts`
- `src/config/env.ts` (updated if new env vars added)
- `src/index.ts`
- `package.json` (new scripts)
