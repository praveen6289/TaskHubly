import {
  registerUser,
  authenticateUser,
  createSession,
  deleteSession,
  changeUserPassword,
} from "../services/authServices.js";

import { env } from "../config/env.js";
import { getSessionCookie } from "../middleware/authenticate.js";

const SESSION_COOKIE_NAME = "taskhubly_session";
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setSessionCookie(res, token) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${Math.floor(SESSION_MAX_AGE_MS / 1000)}`,
  ];

  if (env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(res) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
  ];

  if (env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  res.setHeader("Set-Cookie", parts.join("; "));
}

function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
}

function validatePassword(password) {
  if (typeof password !== "string") {
    return "Password is required";
  }

  if (password.length < 8) {
    return "Password must contain at least 8 characters";
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password must not exceed 72 UTF-8 bytes";
  }

  return null;
}

export async function registerController(req, res) {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 80
  ) {
    return res.status(400).json({
      status: "error",
      message: "Name must be between 2 and 80 characters",
    });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({
      status: "error",
      message: "Enter a valid email address",
    });
  }

  const passwordError = validatePassword(password);

  if (passwordError) {
    return res.status(400).json({
      status: "error",
      message: passwordError,
    });
  }

  try {
    const user = await registerUser({
      name: name.trim(),
      email,
      password,
    });

    const session = await createSession(user.id);

    setSessionCookie(res, session.token);

    return res.status(201).json({
      status: "success",
      message: "Account created successfully",
      data: { user },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "An account with this email already exists",
      });
    }

    throw error;
  }
}

export async function loginController(req, res) {
  const { email, password } = req.body ?? {};

  if (!isValidEmail(email) || typeof password !== "string") {
    return res.status(401).json({
      status: "error",
      message: "Invalid email or password",
    });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(401).json({
      status: "error",
      message: "Invalid email or password",
    });
  }

  const user = await authenticateUser({ email, password });

  if (!user) {
    return res.status(401).json({
      status: "error",
      message: "Invalid email or password",
    });
  }

  const session = await createSession(user.id);

  setSessionCookie(res, session.token);

  return res.status(200).json({
    status: "success",
    message: "Login successful",
    data: { user },
  });
}

export async function getCurrentUserController(req, res) {
  return res.status(200).json({
    status: "success",
    data: { user: req.user },
  });
}

export async function changePasswordController(req, res) {
  const { currentPassword, newPassword } = req.body ?? {};

  if (typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({
      status: "error",
      message: "Current password is required",
    });
  }

  const passwordError = validatePassword(newPassword);

  if (passwordError) {
    return res.status(400).json({
      status: "error",
      message: passwordError,
    });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      status: "error",
      message: "New password must be different from current password",
    });
  }

  const changed = await changeUserPassword({
    userId: req.user.id,
    currentPassword,
    newPassword,
  });

  if (!changed) {
    return res.status(400).json({
      status: "error",
      message:
        "Current password is incorrect or the password could not be changed",
    });
  }

  clearSessionCookie(res);

  return res.status(200).json({
    status: "success",
    message: "Password changed successfully. Please sign in again.",
  });
}

export async function logoutController(req, res) {
  const token = getSessionCookie(req);

  if (token) {
    await deleteSession(token);
  }

  clearSessionCookie(res);

  return res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
}
