import type { FastifyRequest, FastifyReply } from "fastify";

import { env } from "@/config/env";

export const corsMiddleware = async (request: FastifyRequest, reply: FastifyReply) => {
  const origin = request.headers.origin;
  const allowedOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim());

  // Origin 검증
  if (allowedOrigins.includes("*")) {
    reply.header("Access-Control-Allow-Origin", "*");
  } else if (origin && allowedOrigins.includes(origin)) {
    reply.header("Access-Control-Allow-Origin", origin);
    reply.header("Vary", "Origin");
  } else if (origin) {
    // Origin이 허용되지 않는 경우 CORS 에러
    reply.status(403).send({
      success: false,
      error: "CORS policy violation",
    });
    return;
  }

  reply.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
  reply.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  reply.header("Access-Control-Allow-Credentials", "true");
  reply.header("Access-Control-Max-Age", "86400"); // 24시간

  // OPTIONS 요청 처리
  if (request.method === "OPTIONS") {
    reply.status(204).send();
    return;
  }
};
