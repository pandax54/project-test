import { QueryFailedError } from "typeorm";
import AppDataSource from "../config/database";
import { User } from "../entities/user.entity";
import { BusinessRuleError, NotFoundError } from "../errors/app-error";

export interface CreateUserInput {
  name: string;
  email: string;
  firebaseId: string;
}

export interface UpdateUserInput {
  name?: string;
}

const POSTGRES_UNIQUE_VIOLATION = "23505";
const USER_EMAIL_UNIQUE_CONSTRAINT = "uq_user_email";
const USER_FIREBASE_ID_UNIQUE_CONSTRAINT = "uq_user_firebase_id";

type PgDriverError = { code?: string; constraint?: string };

function isUniqueViolation(error: unknown): error is QueryFailedError {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as PgDriverError).code === POSTGRES_UNIQUE_VIOLATION
  );
}

function getRepository() {
  return AppDataSource.getRepository(User);
}

export async function createUser(data: CreateUserInput): Promise<User> {
  const repository = getRepository();
  const user = repository.create(data);

  try {
    return await repository.save(user);
  } catch (error) {
    if (isUniqueViolation(error)) {
      const constraint = (error.driverError as PgDriverError).constraint;
      if (constraint === USER_EMAIL_UNIQUE_CONSTRAINT) {
        throw new BusinessRuleError(
          "EMAIL_ALREADY_EXISTS",
          "A user with this email already exists"
        );
      }
      if (constraint === USER_FIREBASE_ID_UNIQUE_CONSTRAINT) {
        throw new BusinessRuleError(
          "FIREBASE_ID_ALREADY_EXISTS",
          "A user with this Firebase ID already exists"
        );
      }
      throw error;
    }
    throw error;
  }
}

export async function findUserById(id: string): Promise<User | null> {
  return getRepository().findOneBy({ id });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return getRepository().findOneBy({ email });
}

export async function findUserByFirebaseId(
  firebaseId: string
): Promise<User | null> {
  return getRepository().findOneBy({ firebaseId });
}

export async function updateUser(
  id: string,
  data: UpdateUserInput
): Promise<User> {
  const repository = getRepository();
  const user = await repository.findOneBy({ id });

  if (!user) {
    throw new NotFoundError("USER_NOT_FOUND", `User with id ${id} not found`);
  }

  if (data.name !== undefined) {
    user.name = data.name;
  }

  return repository.save(user);
}

export async function deleteUser(id: string): Promise<void> {
  const repository = getRepository();
  const user = await repository.findOneBy({ id });

  if (!user) {
    throw new NotFoundError("USER_NOT_FOUND", `User with id ${id} not found`);
  }

  await repository.remove(user);
}
