import type { FastifyReply, FastifyRequest } from "fastify";

import { Controller, Get } from "@/decorators/controller.decorator";
import logger from "@/utils/logger";

@Controller("/health")
export class HealthController {
  @Get("/")
  async getHealth(request: FastifyRequest, reply: FastifyReply) {
    try {
      return reply.send({
        success: true,
        data: {
          status: "ok",
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          memory: process.memoryUsage(),
        },
      });
    } catch (error) {
      logger.error({ error }, "Health check error");
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}
