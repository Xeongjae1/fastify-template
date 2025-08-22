import crypto from "crypto";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import websocket from "@fastify/websocket";
import type { FastifyInstance } from "fastify";
import Fastify from "fastify";

import { env } from "./config/env";
import { errorHandler } from "./middlewares/error.middleware";
import { autoRegisterControllers } from "./utils/auto-register-controllers";
import { autoRegisterServices } from "./utils/auto-register-services";
import logger, { loggerConfig } from "./utils/logger";

// 타입 확장
declare module "fastify" {
  interface FastifyRequest {
    startTime?: number;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const build = async (): Promise<FastifyInstance> => {
  const app = Fastify({
    logger: loggerConfig,
    genReqId: () => crypto.randomUUID(),
  });

  // 요청 시작 로깅 훅
  app.addHook("onRequest", async (request, _reply) => {
    if (request.url === "/favicon.ico") return;

    request.startTime = Date.now();

    const methodEmojis: Record<string, string> = {
      GET: "📥",
      POST: "📤",
      PUT: "✏️",
      DELETE: "🗑️",
      PATCH: "🔧",
    };

    const emoji = methodEmojis[request.method] || "📄";

    logger.info(
      {
        method: request.method,
        url: request.url,
        userAgent: request.headers["user-agent"],
        ip: request.ip,
      },
      `${emoji} ${request.method} ${request.url} - Request started`
    );
  });

  // 요청 완료 로깅 훅
  app.addHook("onResponse", async (request, reply) => {
    const duration = Date.now() - (request.startTime || 0);

    const getStatusEmoji = (statusCode: number) => {
      if (statusCode >= 500) return "💥";
      if (statusCode >= 400) return "❌";
      if (statusCode >= 300) return "🔄";
      if (statusCode >= 200) return "✅";
      return "❓";
    };

    const getSpeedEmoji = (duration: number) => {
      if (duration < 100) return "⚡";
      if (duration < 500) return "🏃";
      if (duration < 1000) return "🚶";
      if (duration < 3000) return "🐌";
      return "🐢";
    };

    const statusEmoji = getStatusEmoji(reply.statusCode);
    const speedEmoji = getSpeedEmoji(duration);

    logger.info(
      {
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        duration: `${duration}ms`,
        success: reply.statusCode < 400,
      },
      `${statusEmoji} ${speedEmoji} ${request.method} ${request.url} - ${reply.statusCode} (${duration}ms)`
    );
  });

  // 에러 로깅 훅
  app.addHook("onError", async (request, reply, error) => {
    const duration = Date.now() - (request.startTime || 0);

    logger.error(
      {
        method: request.method,
        url: request.url,
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode,
        },
        duration: `${duration}ms`,
      },
      `🔥 💣 ${request.method} ${request.url} - ERROR: ${error.message}`
    );
  });

  // Swagger 등록
  await app.register(swagger, {
    openapi: {
      openapi: "3.0.0",
      info: {
        title: "MCP Manager API",
        version: "1.0.0",
        description: "Model Context Protocol Server Manager API",
      },
      servers: [
        {
          url: `http://${env.HOST}:${env.PORT}`,
          description: "Development server",
        },
      ],
      components: {
        schemas: {
          SuccessResponse: {
            type: "object",
            properties: {
              success: { type: "boolean", example: true },
              data: { type: "object" },
              timestamp: { type: "string", format: "date-time" },
            },
          },
          ErrorResponse: {
            type: "object",
            properties: {
              success: { type: "boolean", example: false },
              error: { type: "string" },
              timestamp: { type: "string", format: "date-time" },
            },
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: false,
    },
  });

  // Rate limiting
  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
    errorResponseBuilder: () => ({
      success: false,
      error: "Rate limit exceeded",
      timestamp: new Date().toISOString(),
    }),
  });

  // Security plugins
  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  // WebSocket plugin
  await app.register(websocket);

  // Error handler
  app.setErrorHandler(errorHandler);

  await autoRegisterServices(app, join(__dirname, "services"));

  await autoRegisterControllers(app, join(__dirname, "controllers"));

  return app;
};
