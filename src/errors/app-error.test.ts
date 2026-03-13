import { describe, it, expect } from "vitest";
import {
  AppError,
  NotFoundError,
  BusinessRuleError,
  UnauthorizedError,
} from "./app-error";

describe("AppError", () => {
  it("should set code, message, and statusCode", () => {
    const error = new AppError("TEST_CODE", "test message", 400);

    expect(error.code).toBe("TEST_CODE");
    expect(error.message).toBe("test message");
    expect(error.statusCode).toBe(400);
  });

  it("should be an instance of Error", () => {
    const error = new AppError("CODE", "msg", 400);

    expect(error).toBeInstanceOf(Error);
  });

  it("should set name to constructor name", () => {
    const error = new AppError("CODE", "msg", 400);

    expect(error.name).toBe("AppError");
  });
});

describe("NotFoundError", () => {
  it("should set statusCode to 404", () => {
    const error = new NotFoundError("NOT_FOUND", "Resource not found");

    expect(error.statusCode).toBe(404);
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("Resource not found");
  });

  it("should be an instance of AppError", () => {
    const error = new NotFoundError("NOT_FOUND", "msg");

    expect(error).toBeInstanceOf(AppError);
  });
});

describe("BusinessRuleError", () => {
  it("should set statusCode to 422", () => {
    const error = new BusinessRuleError("RULE_VIOLATION", "Business rule violated");

    expect(error.statusCode).toBe(422);
    expect(error.code).toBe("RULE_VIOLATION");
  });

  it("should be an instance of AppError", () => {
    const error = new BusinessRuleError("CODE", "msg");

    expect(error).toBeInstanceOf(AppError);
  });
});

describe("UnauthorizedError", () => {
  it("should set statusCode to 401", () => {
    const error = new UnauthorizedError("UNAUTHORIZED", "Not authenticated");

    expect(error.statusCode).toBe(401);
    expect(error.code).toBe("UNAUTHORIZED");
  });

  it("should be an instance of AppError", () => {
    const error = new UnauthorizedError("CODE", "msg");

    expect(error).toBeInstanceOf(AppError);
  });
});
