import "dotenv/config";
import { build } from "./app";
import { env } from "./config/env";
import logger from "./utils/logger";

const start = async () => {
  try {
    const app = await build();

    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    app.log.info(`Server ready at http://${env.HOST}:${env.PORT}`);
    app.log.info(`Swagger docs at http://${env.HOST}:${env.PORT}/docs`);

    // Graceful shutdown
    const signals = ["SIGINT", "SIGTERM"];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        app.log.info(`Received ${signal}, closing server...`);
        try {
          await app.close();
          app.log.info("Server closed");
          process.exit(0);
        } catch (err) {
          app.log.error(
            {
              error: {
                message: (err as Error)?.message,
                stack: (err as Error)?.stack,
              },
            },
            "Error closing server"
          );
          process.exit(1);
        }
      });
    });
  } catch (err) {
    logger.error({ err }, "❌ Error starting server");
    process.exit(1);
  }
};

start();
