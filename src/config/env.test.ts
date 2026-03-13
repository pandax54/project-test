import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { envSchema, loadConfig } from "./env";

const VALID_ENV = {
  PORT: "3000",
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/test",
  FIREBASE_PROJECT_ID: "test-project",
  FIREBASE_API_KEY: "test-api-key",
  FIREBASE_AUTH_DOMAIN: "test.firebaseapp.com",
  FIREBASE_STORAGE_BUCKET: "test.appspot.com",
  FIREBASE_MESSAGING_SENDER_ID: "123456",
  FIREBASE_APP_ID: "1:123456:web:abc",
};

describe("envSchema", () => {
  it("should parse valid environment variables", () => {
    const result = envSchema.safeParse(VALID_ENV);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.PORT).toBe(3000);
      expect(result.data.NODE_ENV).toBe("development");
      expect(result.data.DATABASE_URL).toBe(
        "postgresql://postgres:postgres@localhost:5432/test"
      );
      expect(result.data.FIREBASE_PROJECT_ID).toBe("test-project");
      expect(result.data.FIREBASE_AUTH_EMULATOR_HOST).toBeUndefined();
    }
  });

  it("should reject missing DATABASE_URL", () => {
    const { DATABASE_URL: _, ...envWithoutDb } = VALID_ENV;
    const result = envSchema.safeParse(envWithoutDb);

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.DATABASE_URL).toBeDefined();
    }
  });

  it("should reject missing FIREBASE_PROJECT_ID", () => {
    const { FIREBASE_PROJECT_ID: _, ...envWithoutFirebase } = VALID_ENV;
    const result = envSchema.safeParse(envWithoutFirebase);

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.FIREBASE_PROJECT_ID).toBeDefined();
    }
  });

  it("should coerce PORT from string to number", () => {
    const result = envSchema.safeParse({ ...VALID_ENV, PORT: "8080" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.PORT).toBe(8080);
    }
  });

  it("should reject invalid PORT value", () => {
    const result = envSchema.safeParse({ ...VALID_ENV, PORT: "not-a-number" });

    expect(result.success).toBe(false);
  });

  it("should reject negative PORT value", () => {
    const result = envSchema.safeParse({ ...VALID_ENV, PORT: "-1" });

    expect(result.success).toBe(false);
  });

  it("should default NODE_ENV to development when not set", () => {
    const { NODE_ENV: _, ...envWithoutNodeEnv } = VALID_ENV;
    const result = envSchema.safeParse(envWithoutNodeEnv);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe("development");
    }
  });

  it("should default PORT to 3000 when not set", () => {
    const { PORT: _, ...envWithoutPort } = VALID_ENV;
    const result = envSchema.safeParse(envWithoutPort);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.PORT).toBe(3000);
    }
  });

  it("should reject invalid NODE_ENV value", () => {
    const result = envSchema.safeParse({ ...VALID_ENV, NODE_ENV: "staging" });

    expect(result.success).toBe(false);
  });

  it("should accept optional FIREBASE_AUTH_EMULATOR_HOST", () => {
    const result = envSchema.safeParse({
      ...VALID_ENV,
      FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.FIREBASE_AUTH_EMULATOR_HOST).toBe("127.0.0.1:9099");
    }
  });
});

describe("loadConfig", () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("should exit process with code 1 when required env vars are missing", () => {
    delete process.env.DATABASE_URL;
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_API_KEY;
    delete process.env.FIREBASE_AUTH_DOMAIN;
    delete process.env.FIREBASE_STORAGE_BUCKET;
    delete process.env.FIREBASE_MESSAGING_SENDER_ID;
    delete process.env.FIREBASE_APP_ID;

    const exitSpy = vi
      .spyOn(process, "exit")
      .mockImplementation((() => undefined) as never);
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    loadConfig();

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(consoleSpy).toHaveBeenCalledWith(
      "Invalid environment configuration:",
      expect.any(Object)
    );
  });

  it("should return typed config object when env vars are valid", () => {
    Object.assign(process.env, VALID_ENV);

    const result = loadConfig();

    expect(result.PORT).toBe(3000);
    expect(result.NODE_ENV).toBe("development");
    expect(result.DATABASE_URL).toBe(
      "postgresql://postgres:postgres@localhost:5432/test"
    );
  });
});
