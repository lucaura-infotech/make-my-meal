// Password hashing (scrypt) and signed tokens (HMAC-SHA256) using Node's built-in crypto.
import crypto from "node:crypto";

const TOKEN_DAYS = 30;

export function makeAuth(secret) {
  if (!secret) throw new Error("APP_SECRET is missing");
  const b64 = (s) => Buffer.from(s).toString("base64url");
  const sig = (data) => crypto.createHmac("sha256", secret).update(data).digest("base64url");

  return {
    hashPassword: async (pw) => {
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
      return `${salt}:${hash}`;
    },
    verifyPassword: async (pw, stored) => {
      const [salt, hash] = String(stored || "").split(":");
      if (!salt || !hash) return false;
      const test = crypto.scryptSync(pw, salt, 64);
      const real = Buffer.from(hash, "hex");
      return real.length === test.length && crypto.timingSafeEqual(real, test);
    },
    signToken: async (payload, ttlMs = TOKEN_DAYS * 864e5) => {
      const data = b64(JSON.stringify({ ...payload, exp: Date.now() + ttlMs }));
      return `${data}.${sig(data)}`;
    },
    verifyToken: async (token) => {
      const [data, s] = String(token || "").split(".");
      if (!data || !s) return null;
      const expected = sig(data);
      if (expected.length !== s.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(s))) return null;
      try {
        const p = JSON.parse(Buffer.from(data, "base64url").toString());
        return p.exp > Date.now() ? p : null;
      } catch { return null; }
    },
  };
}
