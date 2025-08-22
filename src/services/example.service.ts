import type { FastifyInstance } from "fastify";

import { Service } from "@/utils/auto-register-services";

@Service("ExampleService")
export class ExampleService {
  constructor(private app: FastifyInstance) {}

  async getData(): Promise<{ message: string; timestamp: string }> {
    this.app.log.info("ExampleService: Fetching data...");

    return {
      message: "Hello from ExampleService",
      timestamp: new Date().toISOString(),
    };
  }

  async processData(input: string): Promise<string> {
    this.app.log.info({ input }, "ExampleService: Processing data");

    // 간단한 데이터 처리 로직
    return input.toUpperCase();
  }

  async validateData(data: any): Promise<boolean> {
    this.app.log.debug({ data }, "ExampleService: Validating data");

    return data && typeof data === "object";
  }
}
