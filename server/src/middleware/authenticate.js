import { getUserFromSession } from "../services/authServices.js";

const SESSION_COOKIE_NAME = "taskhubly_session";

export function getSessionCookie(req) {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) continue;

    const name = cookie.slice(0, separatorIndex).trim();

    if (name !== SESSION_COOKIE_NAME) continue;

    const value = cookie.slice(separatorIndex + 1).trim();

    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }

  return null;
}

export default async function authenticate(req, res, next) {
  try {
    const token = getSessionCookie(req);
    const user = await getUserFromSession(token);

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
