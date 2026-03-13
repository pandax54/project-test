import { describe, it, expect, vi } from "vitest";
import { type Context, type Next } from "koa";
import { errorHandlerMiddleware } from "./error-handler.middleware";
import {
  AppError,
  NotFoundError,
  BusinessRuleError,
  UnauthorizedError,
} from "../errors/app-error";

function createMockContext(): Partial<Context> {
  return {
    status: 200,
    body: undefined,
    log: {
      error: vi.fn(),
    } as unknown as Context["log"],
  };
}

function createNext(error?: unknown): Next {
  return error
    ? async () => { throw error; }
    : async () => {};
}

describe("errorHandlerMiddleware", () => {
  it("should call next when no error is thrown", async () => {
    const ctx = createMockContext() as Context;
    const next = vi.fn().mockResolvedValue(undefined);

    await errorHandlerMiddleware(ctx, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it("should return 404 and correct envelope for NotFoundError", async () => {
    const ctx = createMockContext() as Context;
    const error = new NotFoundError("USER_NOT_FOUND", "User not found");

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(404);
    expect(ctx.body).toEqual({
      error: { code: "USER_NOT_FOUND", message: "User not found" },
    });
  });

  it("should return 422 and correct envelope for BusinessRuleError", async () => {
    const ctx = createMockContext() as Context;
    const error = new BusinessRuleError("EMAIL_EXISTS", "Email already exists");

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(422);
    expect(ctx.body).toEqual({
      error: { code: "EMAIL_EXISTS", message: "Email already exists" },
    });
  });

  it("should return 401 and correct envelope for UnauthorizedError", async () => {
    const ctx = createMockContext() as Context;
    const error = new UnauthorizedError("UNAUTHORIZED", "Not authenticated");

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(401);
    expect(ctx.body).toEqual({
      error: { code: "UNAUTHORIZED", message: "Not authenticated" },
    });
  });

  it("should return 500 and generic envelope for unknown errors", async () => {
    const ctx = createMockContext() as Context;
    const error = new Error("Unexpected crash");

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(500);
    expect(ctx.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  });

  it("should not expose stack trace for unknown errors", async () => {
    const ctx = createMockContext() as Context;
    const error = new Error("Unexpected crash");

    await errorHandlerMiddleware(ctx, createNext(error));

    const body = ctx.body as Record<string, unknown>;
    expect(body.error).not.toHaveProperty("stack");
    expect(JSON.stringify(body)).not.toContain("Unexpected crash");
  });

  it("should log unknown errors with err property", async () => {
    const ctx = createMockContext() as Context;
    const logSpy = vi.fn();
    ctx.log = { error: logSpy } as unknown as Context["log"];
    const error = new Error("boom");

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({ err: error }),
      "Unhandled server error"
    );
  });

  it("should use root logger when ctx.log is not available", async () => {
    const ctx = createMockContext() as Context;
    // Simulate ctx before koa-pino-logger has run
    ctx.log = undefined as unknown as Context["log"];
    const error = new Error("very early error");

    // Should not throw even without ctx.log
    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(500);
  });

  it("should handle AppError with custom status code", async () => {
    const ctx = createMockContext() as Context;
    const error = new AppError("CUSTOM_CODE", "custom message", 403);

    await errorHandlerMiddleware(ctx, createNext(error));

    expect(ctx.status).toBe(403);
    expect(ctx.body).toEqual({
      error: { code: "CUSTOM_CODE", message: "custom message" },
    });
  });
});
