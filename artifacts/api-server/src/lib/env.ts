const sessionSecret = process.env["SESSION_SECRET"];

if (!sessionSecret) {
  throw new Error("SESSION_SECRET environment variable is required.");
}

export const env = {
  jwtSecret: sessionSecret,
  accessTtlSec: 60 * 60, // 1h
  refreshTtlSec: 60 * 60 * 24 * 30, // 30d
};
