import { z } from "zod";

import logger from "@/utils/logger";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().positive().default(3000),
  HOST: z.string().default("0.0.0.0"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("debug"),

  CORS_ORIGIN: z.string().default("*"),

  RATE_LIMIT_MAX: z.coerce.number().positive().default(10),
  RATE_LIMIT_WINDOW: z.coerce.number().positive().default(60000),
});

const parseResult = envSchema.safeParse(process.env);

if (!parseResult.success) {
  logger.error({ error: parseResult.error.format() }, "❌ Invalid environment variables");
  process.exit(1);
}

export const env = parseResult.data;
export type Env = typeof env;
