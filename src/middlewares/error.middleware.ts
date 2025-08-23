import type { FastifyError, FastifyRequest, FastifyReply } from "fastify";
import { ZodError } from "zod";

export const errorHandler = async (
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) => {
  const statusCode = error.statusCode || 500;

  request.log.error(error, `Error ${statusCode}: ${error.message}`);

  // Zod validation errors
  if (error instanceof ZodError) {
    return reply.status(400).send({
      success: false,
      error: "Validation Error",
      details: error.issues,
      timestamp: new Date().toISOString(),
    });
  }

  // Rate limit errors
  if (error.code === "FST_TOO_MANY_REQUESTS") {
    return reply.status(429).send({
      success: false,
      error: "Too Many Requests",
      timestamp: new Date().toISOString(),
    });
  }

  // General error response
  const response = {
    success: false,
    error: error.message || "Internal Server Error",
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  };

  reply.status(statusCode).send(response);
};
