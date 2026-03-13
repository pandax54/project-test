import { QueryFailedError } from "typeorm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BusinessRuleError, NotFoundError } from "../errors/app-error";

const mockRepository = {
  create: vi.fn(),
  save: vi.fn(),
  findOneBy: vi.fn(),
  remove: vi.fn(),
};

vi.mock("../config/database", () => ({
  default: {
    getRepository: vi.fn(() => mockRepository),
  },
}));

vi.mock("typeorm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("typeorm")>();
  return {
    ...actual,
  };
});

import {
  createUser,
  deleteUser,
  findUserByEmail,
  findUserByFirebaseId,
  findUserById,
  updateUser,
} from "./user.service";

const buildUser = (overrides = {}) => ({
  id: "uuid-123",
  name: "Alice",
  email: "alice@example.com",
  firebaseId: "firebase-uid-1",
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  ...overrides,
});

describe("createUser", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should save and return a new user with all fields", async () => {
    const input = {
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-1",
    };
    const created = buildUser();
    mockRepository.create.mockReturnValue(created);
    mockRepository.save.mockResolvedValue(created);

    const result = await createUser(input);

    expect(mockRepository.create).toHaveBeenCalledWith(input);
    expect(mockRepository.save).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it("should throw BusinessRuleError with EMAIL_ALREADY_EXISTS on duplicate email", async () => {
    const uniqueError = new QueryFailedError("", [], new Error("duplicate"));
    Object.assign(uniqueError, {
      driverError: { code: "23505", constraint: "uq_user_email" },
    });
    mockRepository.create.mockReturnValue(buildUser());
    mockRepository.save.mockRejectedValue(uniqueError);

    await expect(
      createUser({
        name: "Alice",
        email: "alice@example.com",
        firebaseId: "firebase-uid-1",
      })
    ).rejects.toMatchObject({ code: "EMAIL_ALREADY_EXISTS" });
  });

  it("should throw BusinessRuleError with FIREBASE_ID_ALREADY_EXISTS on duplicate firebaseId", async () => {
    const uniqueError = new QueryFailedError("", [], new Error("duplicate"));
    Object.assign(uniqueError, {
      driverError: { code: "23505", constraint: "uq_user_firebase_id" },
    });
    mockRepository.create.mockReturnValue(buildUser());
    mockRepository.save.mockRejectedValue(uniqueError);

    await expect(
      createUser({
        name: "Alice",
        email: "new@example.com",
        firebaseId: "firebase-uid-1",
      })
    ).rejects.toMatchObject({ code: "FIREBASE_ID_ALREADY_EXISTS" });
  });
});

describe("findUserById", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return user when found", async () => {
    const user = buildUser();
    mockRepository.findOneBy.mockResolvedValue(user);

    const result = await findUserById("uuid-123");

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: "uuid-123" });
    expect(result).toEqual(user);
  });

  it("should return null when user not found", async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    const result = await findUserById("non-existent-id");

    expect(result).toBeNull();
  });
});

describe("findUserByEmail", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return user when found by email", async () => {
    const user = buildUser();
    mockRepository.findOneBy.mockResolvedValue(user);

    const result = await findUserByEmail("alice@example.com");

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      email: "alice@example.com",
    });
    expect(result).toEqual(user);
  });

  it("should return null when user not found by email", async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    const result = await findUserByEmail("unknown@example.com");

    expect(result).toBeNull();
  });
});

describe("findUserByFirebaseId", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return user when found by firebaseId", async () => {
    const user = buildUser();
    mockRepository.findOneBy.mockResolvedValue(user);

    const result = await findUserByFirebaseId("firebase-uid-1");

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      firebaseId: "firebase-uid-1",
    });
    expect(result).toEqual(user);
  });

  it("should return null when user not found by firebaseId", async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    const result = await findUserByFirebaseId("non-existent-uid");

    expect(result).toBeNull();
  });
});

describe("updateUser", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should update name and return updated user", async () => {
    const existingUser = buildUser();
    const updatedUser = buildUser({ name: "Bob", updatedAt: new Date("2024-06-01") });
    mockRepository.findOneBy.mockResolvedValue(existingUser);
    mockRepository.save.mockResolvedValue(updatedUser);

    const result = await updateUser("uuid-123", { name: "Bob" });

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: "uuid-123" });
    expect(mockRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Bob" })
    );
    expect(result.name).toBe("Bob");
  });

  it("should throw NotFoundError when user does not exist", async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      updateUser("non-existent-id", { name: "Bob" })
    ).rejects.toMatchObject({ code: "USER_NOT_FOUND" });
  });
});

describe("deleteUser", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should remove user when found", async () => {
    const user = buildUser();
    mockRepository.findOneBy.mockResolvedValue(user);
    mockRepository.remove.mockResolvedValue(undefined);

    await deleteUser("uuid-123");

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: "uuid-123" });
    expect(mockRepository.remove).toHaveBeenCalledWith(user);
  });

  it("should throw NotFoundError when user does not exist", async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(deleteUser("non-existent-id")).rejects.toMatchObject({
      code: "USER_NOT_FOUND",
    });
  });
});
