import { readdirSync, statSync } from "fs";
import { join } from "path";
import { pathToFileURL } from "url";

import type { FastifyInstance } from "fastify";

import logger from "./logger";

// 서비스 메타데이터를 위한 데코레이터
export function Service(name?: string) {
  return function <T extends { new (...args: any[]): {} }>(constructor: T) {
    const serviceName = name || constructor.name;
    Reflect.defineMetadata("service:name", serviceName, constructor);
    Reflect.defineMetadata("service:class", constructor, constructor);
    return constructor;
  };
}

// 의존성 주입을 위한 데코레이터
export function Inject(token: string) {
  return function (target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const existingTokens = Reflect.getMetadata("inject:tokens", target) || [];
    existingTokens[parameterIndex] = token;
    Reflect.defineMetadata("inject:tokens", existingTokens, target);
  };
}

// DI 컨테이너
export class DIContainer {
  private static services = new Map<string, any>();
  private static instances = new Map<string, any>();

  static register(token: string, serviceClass: any): void {
    this.services.set(token, serviceClass);
  }

  static registerInstance(token: string, instance: any): void {
    this.instances.set(token, instance);
  }

  static resolve<T>(token: string): T {
    // 이미 생성된 인스턴스가 있으면 반환 (싱글톤)
    if (this.instances.has(token)) {
      return this.instances.get(token);
    }

    // 서비스 클래스 찾기
    const ServiceClass = this.services.get(token);
    if (!ServiceClass) {
      throw new Error(`Service not found: ${token}`);
    }

    // 의존성 해결하여 인스턴스 생성
    const instance = this.createInstance(ServiceClass);
    this.instances.set(token, instance);

    return instance;
  }

  private static createInstance(ServiceClass: any): any {
    try {
      // reflect-metadata로 생성자 매개변수 타입 정보 획득
      const paramTypes = Reflect.getMetadata("design:paramtypes", ServiceClass) || [];
      const injectTokens = Reflect.getMetadata("inject:tokens", ServiceClass) || [];

      const dependencies = paramTypes.map((paramType: any, index: number) => {
        // @Inject 데코레이터로 명시된 토큰이 있으면 사용
        const injectToken = injectTokens[index];
        if (injectToken) {
          return this.resolve(injectToken);
        }

        // 타입 이름으로 해결
        const typeName = paramType.name;
        if (this.instances.has(typeName) || this.services.has(typeName)) {
          return this.resolve(typeName);
        }

        // 기본 타입들 처리
        if (typeName === "FastifyInstance") {
          return this.instances.get("FastifyInstance");
        }

        throw new Error(`Cannot resolve dependency: ${typeName} for ${ServiceClass.name}`);
      });

      return new ServiceClass(...dependencies);
    } catch (error) {
      logger.error({ error }, `Failed to create instance of ${ServiceClass.name}:`);
      throw error;
    }
  }

  static clear(): void {
    this.services.clear();
    this.instances.clear();
  }

  static getRegisteredServices(): string[] {
    return Array.from(this.services.keys());
  }
}

/**
 * 서비스들을 자동으로 등록합니다.
 * @param app - Fastify 인스턴스
 * @param servicesPath - 서비스 디렉토리 경로
 */
export async function autoRegisterServices(app: FastifyInstance, servicesPath: string) {
  // FastifyInstance를 DI 컨테이너에 등록
  DIContainer.registerInstance("FastifyInstance", app);

  const serviceFiles = getServiceFiles(servicesPath);

  // 1단계: 모든 서비스 클래스 수집
  const serviceClasses: { name: string; class: any }[] = [];

  for (const filePath of serviceFiles) {
    try {
      const fileURL = pathToFileURL(filePath).href;
      const module = await import(fileURL);

      for (const exportedItem of Object.values(module)) {
        if (typeof exportedItem === "function" && exportedItem.prototype) {
          const serviceName = Reflect.getMetadata("service:name", exportedItem);

          if (serviceName) {
            serviceClasses.push({ name: serviceName, class: exportedItem });
          }
        }
      }
    } catch (error) {
      logger.error({ error }, `Failed to load service ${filePath}:`);
    }
  }

  // 2단계: 모든 서비스 클래스를 DI 컨테이너에 등록
  for (const { name, class: ServiceClass } of serviceClasses) {
    DIContainer.register(name, ServiceClass);
  }

  // 3단계: 서비스 인스턴스들 생성 및 Fastify에 등록
  for (const { name, class: _ServiceClass } of serviceClasses) {
    try {
      const instance = DIContainer.resolve(name);

      // Fastify 인스턴스에 서비스 등록
      const serviceName = name.charAt(0).toLowerCase() + name.slice(1); // 첫 글자 소문자
      app.decorate(serviceName, instance);

      logger.info(`Registered service: ${name} as app.${serviceName}`);
    } catch (error) {
      logger.error({ error }, `Failed to instantiate service ${name}:`);
    }
  }
}

/**
 * 서비스 파일들을 찾습니다.
 * @param dir - 서비스 디렉토리 경로
 * @returns 서비스 파일 경로들의 배열
 */
function getServiceFiles(dir: string): string[] {
  const files: string[] = [];

  function walk(currentPath: string) {
    try {
      const items = readdirSync(currentPath);

      for (const item of items) {
        const fullPath = join(currentPath, item);
        const stat = statSync(fullPath);

        if (stat.isDirectory()) {
          walk(fullPath);
        } else if (item.endsWith(".service.ts") || item.endsWith(".service.js")) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      logger.warn({ error }, `Could not read directory ${currentPath}:`);
    }
  }

  walk(dir);
  return files;
}

// 타입 확장
declare module "fastify" {
  interface FastifyInstance {
    // 동적으로 등록되는 서비스들을 위한 인덱스 시그니처
    [key: string]: any;
  }
}

// 사용 예시를 위한 샘플 서비스들
/*
// src/services/example.service.ts
import { Service } from "@/utils/auto-register-services";
import { FastifyInstance } from "fastify";

@Service("ExampleService")
export class ExampleService {
  constructor(private app: FastifyInstance) {}

  async doSomething() {
    this.app.log.info("ExampleService doing something...");
  }
}

// src/services/database.service.ts
import { Service, Inject } from "@/utils/auto-register-services";

@Service("DatabaseService")
export class DatabaseService {
  constructor(
    @Inject("FastifyInstance") private app: FastifyInstance,
    @Inject("ExampleService") private exampleService: ExampleService
  ) {}

  async query(sql: string) {
    // 데이터베이스 쿼리 로직
  }
}
*/
