import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";

import type { WebSocketMessage } from "@/types";
import { logger } from "@/utils/logger";

export class WebSocketService {
  private clients: Set<WebSocket> = new Set();

  constructor(private fastify: FastifyInstance) {}

  registerWebSocketRoutes() {
    this.fastify.register(async (fastify) => {
      fastify.get("/ws", { websocket: true }, (connection, req) => {
        const clientIp = req.ip;
        logger.info(`WebSocket client connected from ${clientIp}`);

        this.clients.add(connection);

        connection.on("close", () => {
          this.clients.delete(connection);
          logger.info(`WebSocket client disconnected from ${clientIp}`);
        });

        connection.on("error", (error) => {
          logger.error({ error }, `WebSocket error from ${clientIp}`);
          this.clients.delete(connection);
        });

        this.sendToClient(connection, {
          type: "connected",
          data: { message: "WebSocket connection established" },
          timestamp: Date.now(),
        });
      });
    });
  }

  sendToClient(client: WebSocket, message: WebSocketMessage) {
    if (client.readyState === 1) {
      try {
        client.send(JSON.stringify(message));
      } catch (error) {
        logger.error({ error }, "Failed to send WebSocket message:");
        this.clients.delete(client);
      }
    }
  }

  broadcast(message: WebSocketMessage) {
    const messageStr = JSON.stringify(message);
    let activeClients = 0;

    this.clients.forEach((client) => {
      if (client.readyState === 1) {
        try {
          client.send(messageStr);
          activeClients++;
        } catch (error) {
          logger.error({ error }, "Failed to broadcast message:");
          this.clients.delete(client);
        }
      } else {
        this.clients.delete(client);
      }
    });

    logger.debug(`Broadcasted message to ${activeClients} clients`);
  }

  sendProgress(toolName: string, serverId: string, data: any) {
    this.broadcast({
      type: "progress",
      toolName,
      serverId,
      data,
      timestamp: Date.now(),
    });
  }

  sendComplete(toolName: string, serverId: string, data: any) {
    this.broadcast({
      type: "complete",
      toolName,
      serverId,
      data,
      timestamp: Date.now(),
    });
  }

  sendError(toolName: string, serverId: string, error: any) {
    this.broadcast({
      type: "error",
      toolName,
      serverId,
      data: {
        error: error instanceof Error ? error.message : String(error),
        details: error,
      },
      timestamp: Date.now(),
    });
  }

  getActiveClientCount(): number {
    return this.clients.size;
  }
}
