import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

const url = process.env.DATABASE_URL;

if (!url && process.env.NODE_ENV !== "test") {
  console.warn(
    "[AI-ClassSims] DATABASE_URL is not set — database queries will fail at runtime.\n" +
      "Copy config/env.example to .env.local and add your Neon connection URL.",
  );
}

export const db = drizzle(
  neon(url || "postgresql://placeholder:placeholder@placeholder.neon.tech/placeholder"),
  { schema },
);
