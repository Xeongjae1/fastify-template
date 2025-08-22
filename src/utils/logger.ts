import pino from "pino";

export const loggerConfig =
  process.env.NODE_ENV === "development"
    ? {
        level: process.env.LOG_LEVEL || "debug",
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:yyyy-mm-dd HH:MM:ss",
            ignore: "pid,hostname",
            messageFormat: "{emoji} {msg}",
          },
        },
      }
    : {
        level: process.env.LOG_LEVEL || "warn",
        formatters: {
          level: (label: string) => ({ level: label }),
        },
        timestamp: pino.stdTimeFunctions.isoTime,
      };

// 별도 사용을 위한 pino 인스턴스
export const logger = pino(loggerConfig);

export default logger;
