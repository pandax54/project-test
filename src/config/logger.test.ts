import { describe, it, expect } from "vitest";
import logger, { createLogger } from "./logger";

describe("logger", () => {
  it("should create a pino logger instance with all log methods", () => {
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.fatal).toBe("function");
    expect(typeof logger.trace).toBe("function");
  });

  it("should set level to debug in development", () => {
    expect(logger.level).toBe("debug");
  });

  it("should support child loggers", () => {
    const childLogger = logger.child({ requestId: "test-123" });

    expect(childLogger).toBeDefined();
    expect(typeof childLogger.info).toBe("function");
    expect(typeof childLogger.error).toBe("function");
  });
});

describe("createLogger", () => {
  it("should set level to info in production", () => {
    const productionLogger = createLogger({ NODE_ENV: "production" });

    expect(productionLogger.level).toBe("info");
  });

  it("should set level to debug in development", () => {
    const devLogger = createLogger({ NODE_ENV: "development" });

    expect(devLogger.level).toBe("debug");
  });

  it("should set level to debug in test", () => {
    const testLogger = createLogger({ NODE_ENV: "test" });

    expect(testLogger.level).toBe("debug");
  });
});
