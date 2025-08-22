import type { z } from "zod";

import type { MiddlewareMetadata } from "@/middlewares";

import "reflect-metadata";

// 기존 메타데이터 키들
const CONTROLLER_KEY = Symbol("controller");
const ROUTES_KEY = Symbol("routes");

export interface RouteMetadata {
  method: string;
  path: string;
  handler: string;
  schema?: any;
  preHandler?: string[];
  validation?: {
    body?: z.ZodSchema;
    params?: z.ZodSchema;
    query?: z.ZodSchema;
  };
  middlewares?: MiddlewareMetadata[];
}

export interface ControllerMetadata {
  prefix: string;
}

// Schema 데코레이터 확장
export interface SchemaOptions {
  description?: string;
  tags?: string[];
  security?: any[];
  response?: any;
  body?: any;
  params?: any;
  query?: any;
  // Zod 스키마 추가
  validation?: {
    body?: z.ZodSchema;
    params?: z.ZodSchema;
    query?: z.ZodSchema;
  };
}

export function Controller(prefix: string) {
  return function <T extends { new (...args: any[]): {} }>(constructor: T) {
    Reflect.defineMetadata(CONTROLLER_KEY, { prefix }, constructor);
    return constructor;
  };
}

export function Get(path: string) {
  return createRouteDecorator("GET", path);
}

export function Post(path: string) {
  return createRouteDecorator("POST", path);
}

export function Put(path: string) {
  return createRouteDecorator("PUT", path);
}

export function Delete(path: string) {
  return createRouteDecorator("DELETE", path);
}

export function Patch(path: string) {
  return createRouteDecorator("PATCH", path);
}

function createRouteDecorator(method: string, path: string) {
  return function (target: any, propertyKey: string, _descriptor: PropertyDescriptor) {
    const routes: RouteMetadata[] = Reflect.getMetadata(ROUTES_KEY, target.constructor) || [];

    routes.push({
      method,
      path,
      handler: propertyKey,
    });

    Reflect.defineMetadata(ROUTES_KEY, routes, target.constructor);
  };
}

export function Schema(options: SchemaOptions) {
  return function (target: any, propertyKey: string, _descriptor: PropertyDescriptor) {
    const routes: RouteMetadata[] = Reflect.getMetadata(ROUTES_KEY, target.constructor) || [];
    const route = routes.find((r) => r.handler === propertyKey);

    if (route) {
      // Swagger 스키마 설정
      route.schema = {
        description: options.description,
        tags: options.tags,
        security: options.security,
        response: options.response,
        body: options.body,
        params: options.params,
        query: options.query,
      };

      // Zod validation 설정
      if (options.validation) {
        route.validation = options.validation;
      }
    }

    Reflect.defineMetadata(ROUTES_KEY, routes, target.constructor);
  };
}

export function Auth() {
  return function (target: any, propertyKey: string, _descriptor: PropertyDescriptor) {
    const routes: RouteMetadata[] = Reflect.getMetadata(ROUTES_KEY, target.constructor) || [];
    const route = routes.find((r) => r.handler === propertyKey);

    if (route) {
      route.preHandler = route.preHandler || [];
      route.preHandler.push("authenticate");
    }

    Reflect.defineMetadata(ROUTES_KEY, routes, target.constructor);
  };
}

export function getControllerMetadata(target: any): ControllerMetadata | undefined {
  return Reflect.getMetadata(CONTROLLER_KEY, target);
}

export function getRouteMetadata(target: any): RouteMetadata[] {
  return Reflect.getMetadata(ROUTES_KEY, target) || [];
}
