import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { Controller, Get, Post, Schema } from "@/decorators/controller.decorator";

import { Cors, RateLimit } from "@/decorators/middleware.decorator";

const CreateUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format"),
});

interface CreateUserBody {
  name: string;
  email: string;
}

@Controller("/example")
export class ExampleController {
  constructor(private app: FastifyInstance) {}

  @Get("/public")
  @Cors() // CORS 미들웨어 적용
  @Schema({
    description: "Public endpoint with CORS",
    tags: ["public"],
    response: {
      200: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
        },
      },
    },
  })
  async getPublicData(request: FastifyRequest, reply: FastifyReply) {
    return reply.send({
      success: true,
      message: "This is a public endpoint with CORS enabled",
    });
  }

  @Post("/limited")
  @RateLimit({ maxRequests: 5, windowMs: 60000, message: "Rate limit exceeded for this endpoint" })
  @Schema({
    description: "Rate limited endpoint",
    tags: ["limited"],
    body: {
      type: "object",
      required: ["name", "email"],
      properties: {
        name: { type: "string" },
        email: { type: "string", format: "email" },
      },
    },
    validation: {
      body: CreateUserSchema,
    },
  })
  async createLimitedResource(
    request: FastifyRequest<{ Body: CreateUserBody }>,
    reply: FastifyReply
  ) {
    const { name, email } = request.body;

    return reply.send({
      success: true,
      message: `Created resource for ${name} (${email})`,
    });
  }

  @Get("/protected")
  @Cors()
  @RateLimit({ maxRequests: 10, windowMs: 300000 }) // 5분에 10번
  @Schema({
    description: "Protected endpoint with both CORS and rate limiting",
    tags: ["protected"],
  })
  async getProtectedData(request: FastifyRequest, reply: FastifyReply) {
    return reply.send({
      success: true,
      message: "This endpoint has both CORS and rate limiting",
      timestamp: new Date().toISOString(),
    });
  }

  @Post("/bulk-operation")
  @RateLimit({
    maxRequests: 1,
    windowMs: 10000,
    message: "Bulk operations are limited to 1 per 10 seconds",
  })
  @Schema({
    description: "Bulk operation with strict rate limiting",
    tags: ["bulk"],
  })
  async bulkOperation(request: FastifyRequest, reply: FastifyReply) {
    // 무거운 작업 시뮬레이션
    await new Promise((resolve) => setTimeout(resolve, 1000));

    return reply.send({
      success: true,
      message: "Bulk operation completed",
    });
  }
}
