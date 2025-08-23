import "reflect-metadata";

const MIDDLEWARE_KEY = Symbol("middleware");

export interface MiddlewareMetadata {
  name: string;
  handler: string;
  options?: any;
}

export interface RateLimitOptions {
  maxRequests?: number;
  windowMs?: number;
  message?: string;
}

export function Cors() {
  return function (target: any, propertyKey: string, _descriptor: PropertyDescriptor) {
    addMiddleware(target.constructor, propertyKey, {
      name: "cors",
      handler: "corsMiddleware",
    });
  };
}

export function RateLimit(options: RateLimitOptions = {}) {
  return function (target: any, propertyKey: string, _descriptor: PropertyDescriptor) {
    addMiddleware(target.constructor, propertyKey, {
      name: "rateLimit",
      handler: "rateLimitMiddleware",
      options: {
        maxRequests: options.maxRequests || 10,
        windowMs: options.windowMs || 60000,
        message: options.message || "Too many requests",
      },
    });
  };
}

function addMiddleware(target: any, propertyKey: string, middleware: MiddlewareMetadata) {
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
