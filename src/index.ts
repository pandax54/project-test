import "reflect-metadata";
import config from "./config/env";
import logger from "./config/logger";
import AppDataSource from "./config/database";
import app from "./app";

async function startServer(): Promise<void> {
  try {
    await AppDataSource.initialize();
    logger.info("Database connection established");
  } catch (error: unknown) {
    logger.error({ err: error }, "Database connection failed");
    process.exit(1);
  }

  app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, "Server started");
  });
}

startServer();
