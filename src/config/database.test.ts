import { describe, it, expect } from "vitest";
import AppDataSource, { createDataSourceOptions } from "./database";

describe("createDataSourceOptions", () => {
  it("should return postgres as the database type", () => {
    const options = createDataSourceOptions();

    expect(options.type).toBe("postgres");
  });

  it("should set synchronize to false", () => {
    const options = createDataSourceOptions();

    expect(options.synchronize).toBe(false);
  });

  it("should use DATABASE_URL from config", () => {
    const options = createDataSourceOptions();

    expect(options.url).toBeDefined();
    expect(typeof options.url).toBe("string");
  });

  it("should configure entity and migration paths", () => {
    const options = createDataSourceOptions();

    expect(options.entities).toBeDefined();
    expect(options.migrations).toBeDefined();
    expect(Array.isArray(options.entities)).toBe(true);
    expect(Array.isArray(options.migrations)).toBe(true);
  });

  it("should enable full logging in development", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "development",
    });

    expect(options.logging).toBe(true);
  });

  it("should restrict logging to error and warn in production", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "production",
    });

    expect(options.logging).toEqual(["error", "warn"]);
  });

  it("should enable migrationsRun in production", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "production",
    });

    expect(options.migrationsRun).toBe(true);
  });

  it("should disable migrationsRun in development", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "development",
    });

    expect(options.migrationsRun).toBe(false);
  });

  it("should enable SSL in production", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "production",
    });

    expect(options.ssl).toEqual({ rejectUnauthorized: true });
  });

  it("should not enable SSL in development", () => {
    const options = createDataSourceOptions({
      DATABASE_URL: "postgresql://localhost/test",
      NODE_ENV: "development",
    });

    expect(options.ssl).toBeUndefined();
  });

  it("should configure connection timeout and pool size", () => {
    const options = createDataSourceOptions();

    expect(options.connectTimeoutMS).toBe(10_000);
    expect(options.extra).toEqual({ max: 10 });
  });

  it("should use SnakeNamingStrategy", () => {
    const options = createDataSourceOptions();

    expect(options.namingStrategy).toBeDefined();
    expect(options.namingStrategy?.constructor.name).toBe(
      "SnakeNamingStrategy"
    );
  });
});

describe("AppDataSource", () => {
  it("should be a DataSource instance", () => {
    expect(AppDataSource).toBeDefined();
    expect(AppDataSource.options.type).toBe("postgres");
  });

  it("should have synchronize set to false", () => {
    expect(AppDataSource.options.synchronize).toBe(false);
  });

  it("should not be initialized by default", () => {
    expect(AppDataSource.isInitialized).toBe(false);
  });
});
