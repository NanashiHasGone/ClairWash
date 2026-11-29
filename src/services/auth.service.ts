import type { ZodError } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import {
  SESSION_KEY,
} from "@/lib/storage/storage-keys";
import { sessionStorageAdapter } from "@/lib/storage/session-storage.adapter";
import type { StorageAdapter } from "@/lib/storage/storage.adapter";
import { nowIso } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import {
  loginSchema,
  registerCustomerSchema,
  type LoginInput,
  type RegisterCustomerInput,
} from "@/schemas/auth";
import type { Credentials, Session, User } from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

function validationError(error: ZodError): AppError {
  return createError(
    "VALIDATION_FAILED",
    error.issues[0]?.message ?? "Data yang dimasukkan tidak valid.",
  );
}

export interface AuthService {
  login(input: LoginInput): Promise<Result<User>>;
  logout(): Result<void>;
  registerCustomer(input: RegisterCustomerInput): Promise<Result<User>>;
  getCurrentUser(): Promise<Result<User | null>>;
}

export function createAuthService(
  container: ServiceContainer = createDefaultContainer(),
  sessionAdapter: StorageAdapter = sessionStorageAdapter,
): AuthService {
  const { users: userRepository, credentials: credentialRepository } =
    container.repositories;

  function writeSession(user: User): Result<void, AppError> {
    const session: Session = { userId: user.id, role: user.role };
    return sessionAdapter.write(SESSION_KEY, session);
  }

  return {
    async login(input: LoginInput): Promise<Result<User>> {
      const parsed = loginSchema.safeParse(input);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const { email, password } = parsed.data;
      const usersResult = userRepository.getAll();

      if (!usersResult.ok) {
        return err(usersResult.error);
      }

      const user = usersResult.value.find((item) => item.email === email);

      if (!user) {
        return err(
          createError("NOT_FOUND", "Email atau kata sandi tidak sesuai."),
        );
      }

      if (user.status === "inactive") {
        return err(
          createError(
            "FORBIDDEN",
            "Akun ini tidak aktif. Hubungi administrator untuk mengaktifkannya.",
          ),
        );
      }

      const credentialResult = credentialRepository.getById(user.id);

      if (!credentialResult.ok) {
        return err(credentialResult.error);
      }

      const credential = credentialResult.value;

      if (!credential) {
        return err(
          createError("NOT_FOUND", "Kredensial akun tidak ditemukan."),
        );
      }

      const passwordHash = await hashPassword(password);

      if (passwordHash !== credential.passwordHash) {
        return err(
          createError("VALIDATION_FAILED", "Email atau kata sandi tidak sesuai."),
        );
      }

      const sessionResult = writeSession(user);

      if (!sessionResult.ok) {
        return err(sessionResult.error);
      }

      return ok(user);
    },

    logout(): Result<void> {
      return sessionAdapter.remove(SESSION_KEY);
    },

    async registerCustomer(
      input: RegisterCustomerInput,
    ): Promise<Result<User>> {
      const parsed = registerCustomerSchema.safeParse(input);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const usersResult = userRepository.getAll();

      if (!usersResult.ok) {
        return err(usersResult.error);
      }

      if (
        usersResult.value.some((item) => item.email === parsed.data.email)
      ) {
        return err(
          createError("CONFLICT", "Email tersebut sudah terdaftar."),
        );
      }

      const timestamp = nowIso();
      const user: User = {
        id: createId("usr_"),
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        role: "customer",
        status: "active",
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      const userResult = userRepository.create(user);

      if (!userResult.ok) {
        return err(userResult.error);
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const credentials: Credentials = {
        id: user.id,
        userId: user.id,
        passwordHash,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      const credentialResult = credentialRepository.create(credentials);

      if (!credentialResult.ok) {
        userRepository.remove(user.id);
        return err(credentialResult.error);
      }

      const sessionResult = writeSession(user);

      if (!sessionResult.ok) {
        credentialRepository.remove(user.id);
        userRepository.remove(user.id);
        return err(sessionResult.error);
      }

      return ok(user);
    },

    async getCurrentUser(): Promise<Result<User | null>> {
      const sessionResult = sessionAdapter.read<Session>(SESSION_KEY);

      if (!sessionResult.ok) {
        return err(sessionResult.error);
      }

      const session = sessionResult.value;

      if (session === null) {
        return ok(null);
      }

      const userResult = userRepository.getById(session.userId);

      if (!userResult.ok) {
        return err(userResult.error);
      }

      const user = userResult.value;

      if (!user || user.status !== "active" || user.role !== session.role) {
        sessionAdapter.remove(SESSION_KEY);
        return ok(null);
      }

      return ok(user);
    },
  };
}

export const authService = createAuthService();
