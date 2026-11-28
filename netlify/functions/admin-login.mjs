
import {
  json,
  createSessionCookie,
  clearSessionCookie,
  validAdminSession
} from "../lib/shared.mjs";

export default async function handler(request) {
  // Memeriksa status login admin
  if (request.method === "GET") {
    return json({
      authenticated: validAdminSession(request)
    });
  }

  if (request.method !== "POST") {
    return json(
      { error: "Method not allowed" },
      405,
      { Allow: "GET, POST" }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json(
      { error: "Data login tidak valid." },
      400
    );
  }

  // Logout admin
  if (body.logout === true) {
    return json(
      { success: true },
      200,
      { "Set-Cookie": clearSessionCookie() }
    );
  }

  // Login admin
  const validUsername =
    process.env.ENZET_ADMIN_USERNAME || "admin";

  const validPassword =
    process.env.ENZET_ADMIN_PASSWORD;

  if (
    !validPassword ||
    body.username !== validUsername ||
    body.password !== validPassword
  ) {
    return json(
      { error: "Username atau password salah." },
      401
    );
  }

  return json(
    { success: true },
    200,
    { "Set-Cookie": createSessionCookie() }
  );
}
