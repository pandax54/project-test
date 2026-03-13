Need to define some project-wide standards and tools before we can start creating tasks and implementing features. Here are some questions we need to answer:

- are we going to use ORM? which one? TypeORM, Prisma, Sequelize? [node.md, execute-review.md, execute-qa.md]
- which package manager are we going to use? npm or yarn? pnpm? [once decided need to be changed in node.md]
- which test spech? Jest, Mocha, Vitest? [tests.md]
- which linting and formatting tools? ESLint, Prettier?
- which logging library? Winston, Pino, Bunyan? [logging.md, execute-review.md]
- which tools for database migrations? TypeORM migrations, Prisma Migrate, Knex?
- which tools for API documentation? Swagger, OpenAPI, Postman?
- which tools for monitoring and observability? Datadog, New Relic, Prometheus
- which typescript configuration and standards are we going to follow? strict mode, no implicit any, etc?
- which branching strategy are we going to follow? Gitflow, trunk-based development, etc?
- which cloud provider are we going to use? AWS, GCP, Azure?
- which library to request external APIs? Axios, node-fetch, got? [once decided need to be changed in node.md and http.md]
- which library for environment variable management? dotenv, config, etc?

Suggestions:

- ORM: Prisma (with Prisma Migrate) (but especially this one I'm strongly open to discussion, I have more experience with TypeORM and knex) [node.md]
- Tests: Vitest [tests.md]
- Linting/Formatting: ESLint + Prettier
- Logging: Pino [logging.md, execute-review.md]
- API Docs: Swagger/OpenAPI
- TypeScript: strict mode [node.md]
- Branching: trunk-based development
- Cloud: GCP
- HTTP Client: Axios [http.md]
- Env Management: dotenv + Zod validation [http.md]

Already defined in the project setup, but just to confirm:

- nodejs
- koa
- postgres
- typescript
- ci/cd with github actions
- docker for local development and testing
- firebase auth for authentication and authorization
- REST
