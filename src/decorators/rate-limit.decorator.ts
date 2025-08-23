import type { FastifyRequest, FastifyReply } from "fastify";

interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  message?: string;
}

interface RequestInfo {
  count: number;
  resetTime: number;
}

const requestCounts = new Map<string, RequestInfo>();

// 주기적으로 만료된 엔트리 정리 (메모리 누수 방지)
setInterval(() => {
  const now = Date.now();
  for (const [key, info] of requestCounts.entries()) {
    if (now > info.resetTime) {
      requestCounts.delete(key);
    }
  }
}, 60000); // 1분마다 정리

export const rateLimitMiddleware = (options: RateLimitOptions) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const key = request.ip;
    const now = Date.now();
    const windowMs = options.windowMs;

    const userRequests = requestCounts.get(key);

    if (!userRequests || now > userRequests.resetTime) {
      // 새로운 윈도우 시작
      requestCounts.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });

      // 응답 헤더 추가
      reply.header("X-RateLimit-Limit", options.maxRequests);
      reply.header("X-RateLimit-Remaining", options.maxRequests - 1);
      reply.header("X-RateLimit-Reset", new Date(now + windowMs).toISOString());
      return;
    }

    if (userRequests.count >= options.maxRequests) {
      const remainingTime = Math.ceil((userRequests.resetTime - now) / 1000);

      reply.header("X-RateLimit-Limit", options.maxRequests);
      reply.header("X-RateLimit-Remaining", 0);
      reply.header("X-RateLimit-Reset", new Date(userRequests.resetTime).toISOString());
      reply.header("Retry-After", remainingTime);

      reply.status(429).send({
        success: false,
        error: options.message || "Too many requests",
        retryAfter: remainingTime,
      });
      return;
    }

    userRequests.count++;

    // 응답 헤더 추가
    reply.header("X-RateLimit-Limit", options.maxRequests);
    reply.header("X-RateLimit-Remaining", options.maxRequests - userRequests.count);
    reply.header("X-RateLimit-Reset", new Date(userRequests.resetTime).toISOString());
  };
};
