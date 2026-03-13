import pino, { type Logger } from "pino";
import config, { type EnvConfig } from "./env";

const REDACT_PATHS = [
  "req.headers.authorization",
  "*.password",
  "*.token",
  "*.email",
];

export function createLogger(envConfig: Pick<EnvConfig, "NODE_ENV">): Logger {
  const isProduction = envConfig.NODE_ENV === "production";

  return pino({
    level: isProduction ? "info" : "debug",
    ...(isProduction ? {} : { transport: { target: "pino-pretty" } }),
    redact: REDACT_PATHS,
  });
}

const logger = createLogger(config);

export default logger;
