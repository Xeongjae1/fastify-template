import { readdirSync, statSync } from "fs";
import { join } from "path";
import { pathToFileURL } from "url";

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { getControllerMetadata, getRouteMetadata } from "@/decorators/controller.decorator";
import type { MiddlewareMetadata } from "@/middlewares";
import {
  corsMiddleware,
  getMiddlewareMetadata,
  rateLimitMiddleware,
  validateBody,
  validateParams,
  validateQuery,
} from "@/middlewares";

/**
 * Fastify 인스턴스에 컨트롤러를 자동으로 등록합니다.
 * @param app - Fastify 인스턴스
 * @param controllersPath - 컨트롤러 디렉토리 경로
 */
export async function autoRegisterControllers(app: FastifyInstance, controllersPath: string) {
  const controllerFiles = getControllerFiles(controllersPath);

  for (const filePath of controllerFiles) {
    // 파일 경로를 URL로 변환
    // Node.js 14 이상에서 import()를 사용하기 위해 URL 형식이 필요
    const fileURL = pathToFileURL(filePath).href;
    const module = await import(fileURL);

    // 모듈에서 클래스들 찾기
    for (const exportedItem of Object.values(module)) {
      if (typeof exportedItem === "function" && exportedItem.prototype) {
        const controllerMetadata = getControllerMetadata(exportedItem);

        if (controllerMetadata) {
          await registerController(app, exportedItem, controllerMetadata);
        }
      }
    }
  }
}

/**
 * 지정된 디렉토리에서 모든 컨트롤러 파일을 재귀적으로 가져옵니다.
 * @param dir - 컨트롤러 파일을 검색할 디렉토리
 * @returns 컨트롤러 파일 경로들의 배열
 */
function getControllerFiles(dir: string): string[] {
  const files: string[] = [];

  function walk(currentPath: string) {
    const items = readdirSync(currentPath);

    for (const item of items) {
      const fullPath = join(currentPath, item);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (item.endsWith(".controller.ts") || item.endsWith(".controller.js")) {
        files.push(fullPath);
      }
    }
  }

  walk(dir);
  return files;
}

/**
 * 컨트롤러 생성자 매개변수를 분석하여 의존성을 주입합니다.
 */
function createControllerInstance(ControllerClass: any, app: FastifyInstance) {
  try {
    const paramTypes = Reflect.getMetadata("design:paramtypes", ControllerClass) || [];

    if (paramTypes.length === 0) {
      return new ControllerClass();
    }

    const dependencies = paramTypes.map((paramType: any) => {
      if (paramType.name === "FastifyInstance") {
        return app;
      }
      // 다른 의존성들도 여기서 해결
      throw new Error(`Cannot resolve dependency: ${paramType.name}`);
    });

    return new ControllerClass(...dependencies);
  } catch (error) {
    app.log.error(`Failed to create controller instance: ${error}`);
    return new ControllerClass();
  }
}

/**
 * Fastify 인스턴스에 컨트롤러를 등록합니다.
 * @param app - Fastify 인스턴스
 * @param ControllerClass - 등록할 컨트롤러 클래스
 * @param metadata - 컨트롤러 메타데이터
 */
async function registerController(app: FastifyInstance, ControllerClass: any, metadata: any) {
  const routes = getRouteMetadata(ControllerClass);
  const middlewares = getMiddlewareMetadata(ControllerClass);
  const instance = createControllerInstance(ControllerClass, app);

  await app.register(
    async (fastify) => {
      for (const route of routes) {
        // 라우트별 미들웨어 가져오기
        const routeMiddlewares = middlewares.get(route.handler) || [];

        const routeOptions: any = {
          method: route.method,
          url: route.path,
          handler: async (request: FastifyRequest, reply: FastifyReply) => {
            // 커스텀 미들웨어 실행
            for (const middleware of routeMiddlewares) {
              try {
                await executeMiddleware(middleware, request, reply);
                if (reply.sent) return;
              } catch (error) {
                request.log.error({ error, middleware: middleware.name }, "Middleware error");
                return reply.status(500).send({
                  success: false,
                  error: "Middleware execution failed",
                });
              }
            }

            // Validation 실행
            if (route.validation) {
              try {
                if (route.validation.body) {
                  await validateBody(route.validation.body)(request, reply);
                  if (reply.sent) return;
                }

                if (route.validation.params) {
                  await validateParams(route.validation.params)(request, reply);
                  if (reply.sent) return;
                }

                if (route.validation.query) {
                  await validateQuery(route.validation.query)(request, reply);
                  if (reply.sent) return;
                }
              } catch (error) {
                request.log.error({ error }, "Validation error");
                return reply.status(500).send({
                  success: false,
                  error: "Internal validation error",
                });
              }
            }

            // 원래 핸들러 실행
            return await instance[route.handler](request, reply);
          },
        };

        // Swagger 스키마 추가
        if (route.schema) {
          routeOptions.schema = route.schema;
        }

        // preHandler 추가
        if (route.preHandler && route.preHandler.length > 0) {
          routeOptions.preHandler = route.preHandler.map((handlerName: string) => {
            if (handlerName === "authenticate") {
              return (fastify as any).authenticate;
            }
            return handlerName;
          });
        }

        fastify.route(routeOptions);
        app.log.info(`Registered ${route.method} ${metadata.prefix}${route.path}`);
      }
    },
    { prefix: metadata.prefix }
  );
}

async function executeMiddleware(
  middleware: MiddlewareMetadata,
  request: FastifyRequest,
  reply: FastifyReply
) {
  switch (middleware.name) {
    case "cors":
      await corsMiddleware(request, reply);
      break;
    case "rateLimit": {
      const rateLimitHandler = rateLimitMiddleware(middleware.options);
      await rateLimitHandler(request, reply);
      break;
    }
    default:
      throw new Error(`Unknown middleware: ${middleware.name}`);
  }
}
