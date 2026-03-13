import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import AppDataSource from "../config/database";
import { User } from "../entities/user.entity";
import { BusinessRuleError, NotFoundError } from "../errors/app-error";
import {
  createUser,
  deleteUser,
  findUserByEmail,
  findUserByFirebaseId,
  findUserById,
  updateUser,
} from "./user.service";

describe("UserService integration", () => {
  beforeAll(async () => {
    await AppDataSource.initialize();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  beforeEach(async () => {
    await AppDataSource.getRepository(User).clear();
  });

  it("should create a user and return it with a UUID", async () => {
    const user = await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    expect(user.id).toBeTruthy();
    expect(user.name).toBe("Alice");
    expect(user.email).toBe("alice@example.com");
    expect(user.firebaseId).toBe("firebase-uid-alice");
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  it("should find user by id", async () => {
    const created = await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    const found = await findUserById(created.id);

    expect(found).not.toBeNull();
    expect(found!.id).toBe(created.id);
  });

  it("should return null for findUserById when not found", async () => {
    const result = await findUserById("00000000-0000-0000-0000-000000000000");
    expect(result).toBeNull();
  });

  it("should find user by email", async () => {
    await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    const found = await findUserByEmail("alice@example.com");
    expect(found).not.toBeNull();
    expect(found!.email).toBe("alice@example.com");
  });

  it("should find user by firebaseId", async () => {
    await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    const found = await findUserByFirebaseId("firebase-uid-alice");
    expect(found).not.toBeNull();
    expect(found!.firebaseId).toBe("firebase-uid-alice");
  });

  it("should update user name", async () => {
    const created = await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    const updated = await updateUser(created.id, { name: "Alicia" });

    expect(updated.name).toBe("Alicia");
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      created.updatedAt.getTime()
    );
  });

  it("should throw NotFoundError when updating non-existent user", async () => {
    await expect(
      updateUser("00000000-0000-0000-0000-000000000000", { name: "Ghost" })
    ).rejects.toMatchObject({ code: "USER_NOT_FOUND" });
  });

  it("should delete user", async () => {
    const created = await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    await deleteUser(created.id);

    const found = await findUserById(created.id);
    expect(found).toBeNull();
  });

  it("should throw NotFoundError when deleting non-existent user", async () => {
    await expect(
      deleteUser("00000000-0000-0000-0000-000000000000")
    ).rejects.toMatchObject({ code: "USER_NOT_FOUND" });
  });

  it("should throw BusinessRuleError with EMAIL_ALREADY_EXISTS on duplicate email", async () => {
    await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    await expect(
      createUser({
        name: "Alice2",
        email: "alice@example.com",
        firebaseId: "firebase-uid-alice2",
      })
    ).rejects.toMatchObject({ code: "EMAIL_ALREADY_EXISTS" });
  });

  it("should throw BusinessRuleError with FIREBASE_ID_ALREADY_EXISTS on duplicate firebaseId", async () => {
    await createUser({
      name: "Alice",
      email: "alice@example.com",
      firebaseId: "firebase-uid-alice",
    });

    await expect(
      createUser({
        name: "Alice2",
        email: "alice2@example.com",
        firebaseId: "firebase-uid-alice",
      })
    ).rejects.toMatchObject({ code: "FIREBASE_ID_ALREADY_EXISTS" });
  });
});
