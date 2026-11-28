import { json } from "../lib/shared.mjs";

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  const { username, password } = await req.json();

  const validUsername = process.env.ENZET_ADMIN_USERNAME || "admin";
  const validPassword = process.env.ENZET_ADMIN_PASSWORD;

  if (!validPassword || username !== validUsername || password !== validPassword) {
    return json({ error: "Username atau password salah" }, { status: 401 });
  }

  return json(
    { success: true },
    {
      headers: {
        "Set-Cookie": `enzet_admin=${validPassword}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400`
      }
    }
  );
};
