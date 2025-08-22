export { corsMiddleware } from "./cors.middleware";
export { errorHandler } from "./error.middleware";
export { rateLimitMiddleware } from "./rate-limit.middleware";
export { validateBody, validateParams, validateQuery } from "./validation.middleware";

const MIDDLEWARE_KEY = Symbol("middleware");

export interface MiddlewareMetadata {
  name: string;
  handler: string;
  options?: any;
}

export function addMiddleware(target: any, propertyKey: string, middleware: MiddlewareMetadata) {
  const middlewares: Map<string, MiddlewareMetadata[]> =
    Reflect.getMetadata(MIDDLEWARE_KEY, target) || new Map();

  const routeMiddlewares = middlewares.get(propertyKey) || [];
  routeMiddlewares.push(middleware);
  middlewares.set(propertyKey, routeMiddlewares);

  Reflect.defineMetadata(MIDDLEWARE_KEY, middlewares, target);
}

export function getMiddlewareMetadata(target: any): Map<string, MiddlewareMetadata[]> {
  return Reflect.getMetadata(MIDDLEWARE_KEY, target) || new Map();
}
