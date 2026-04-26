import type {} from "express-serve-static-core";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: "admin" | "operator" | "viewer";
        email: string;
        name: string;
      };
    }
  }
}
