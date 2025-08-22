import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

import { WebSocketService } from "@/services/websocket.service";

export default fp(async (app: FastifyInstance) => {
  const wsService = new WebSocketService(app);
  app.decorate("websocketService", wsService);

  wsService.registerWebSocketRoutes();
});

declare module "fastify" {
  interface FastifyInstance {
    websocketService: WebSocketService;
  }
}
