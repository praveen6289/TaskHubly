import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { v4 as uuid } from "uuid";
import { getDatabase } from "../config/database.js";

const BCRYPT_ROUNDS = 12;
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

const usersCollection = () => getDatabase().collection("users");
const sessionsCollection = () => getDatabase().collection("sessions");

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function registerUser({ name, email, password }) {
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    throw new TypeError("Invalid registration data");
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error(
      "Password must be 8 or more characters and no more than 72 UTF-8 bytes",
    );
  }

  const now = new Date();

  const user = {
    id: uuid(),
    name: name.trim(),
    email: normalizeEmail(email),
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    createdAt: now,
    updatedAt: now,
  };

  await usersCollection().insertOne(user);

  return publicUser(user);
}

export async function authenticateUser({ email, password }) {
  if (typeof email !== "string" || typeof password !== "string") {
    return null;
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return null;
  }

  const user = await usersCollection().findOne({
    email: normalizeEmail(email),
  });

  if (!user) return null;

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) return null;

  return publicUser(user);
}

export async function createSession(userId) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  await sessionsCollection().insertOne({
    id: uuid(),
    userId,
    tokenHash: hashSessionToken(token),
    createdAt: now,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function getUserFromSession(token) {
  if (typeof token !== "string" || !token) {
    return null;
  }

  const tokenHash = hashSessionToken(token);

  const session = await sessionsCollection().findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  });

  if (!session) return null;

  const user = await usersCollection().findOne({
    id: session.userId,
  });

  return user ? publicUser(user) : null;
}

export async function deleteSession(token) {
  if (typeof token !== "string" || !token) {
    return;
  }

  await sessionsCollection().deleteOne({
    tokenHash: hashSessionToken(token),
  });
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
}) {
  const user = await usersCollection().findOne({ id: userId });

  if (!user) {
    return false;
  }

  const passwordMatches = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!passwordMatches) {
    return false;
  }

  const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  // Revoke every session belonging to this account.
  await sessionsCollection().deleteMany({ userId });

  // Match the old hash to prevent concurrent password changes
  // from overwriting one another.
  const result = await usersCollection().updateOne(
    {
      id: userId,
      passwordHash: user.passwordHash,
    },
    {
      $set: {
        passwordHash: newPasswordHash,
        updatedAt: new Date(),
      },
    },
  );

  return result.modifiedCount === 1;
}
