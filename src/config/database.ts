import { DataSource, type DataSourceOptions } from "typeorm";
import { SnakeNamingStrategy } from "typeorm-naming-strategies";
import { User } from "../entities/user.entity";
import { CreateUserTable1773402623221 } from "../migrations/1773402623221-CreateUserTable";
import config, { type EnvConfig } from "./env";

const DEFAULT_POOL_SIZE = 10;
const CONNECTION_TIMEOUT_MS = 10_000;

export function createDataSourceOptions(
  envConfig: Pick<EnvConfig, "DATABASE_URL" | "NODE_ENV"> = config
): DataSourceOptions {
  const isProduction = envConfig.NODE_ENV === "production";

  return {
    type: "postgres",
    url: envConfig.DATABASE_URL,
    entities: [User],
    migrations: [CreateUserTable1773402623221],
    synchronize: false,
    logging: isProduction ? ["error", "warn"] : true,
    migrationsRun: isProduction,
    namingStrategy: new SnakeNamingStrategy(),
    connectTimeoutMS: CONNECTION_TIMEOUT_MS,
    extra: {
      max: DEFAULT_POOL_SIZE,
    },
    ...(isProduction
      ? { ssl: { rejectUnauthorized: true } }
      : {}),
  };
}

const AppDataSource = new DataSource(createDataSourceOptions());

export default AppDataSource;
