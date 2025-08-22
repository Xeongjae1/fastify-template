import type { FastifyInstance } from "fastify";

import { Inject, Service } from "@/utils/auto-register-services";

import { ExampleService } from "./example.service";

@Service("DatabaseService")
export class DatabaseService {
  constructor(
    private app: FastifyInstance,
    @Inject("ExampleService") private exampleService: ExampleService
  ) {}

  async findUser(id: string): Promise<{ id: string; name: string } | null> {
    this.app.log.info({ userId: id }, "DatabaseService: Finding user");

    // ExampleService 사용 예시
    const isValid = await this.exampleService.validateData({ id });
    if (!isValid) {
      return null;
    }

    // 실제로는 데이터베이스 쿼리
    return {
      id,
      name: `User ${id}`,
    };
  }

  async createUser(userData: { name: string }): Promise<{ id: string; name: string }> {
    this.app.log.info({ userData }, "DatabaseService: Creating user");

    // ExampleService의 데이터 처리 사용
    const processedName = await this.exampleService.processData(userData.name);

    const newUser = {
      id: Math.random().toString(36).substr(2, 9),
      name: processedName,
    };

    return newUser;
  }

  async getAllUsers(): Promise<{ id: string; name: string }[]> {
    this.app.log.info("DatabaseService: Getting all users");

    // ExampleService에서 데이터 가져오기
    const serviceData = await this.exampleService.getData();
    this.app.log.debug({ serviceData }, "Got data from ExampleService");

    // 실제로는 데이터베이스에서 가져옴
    return [
      { id: "1", name: "Alice" },
      { id: "2", name: "Bob" },
      { id: "3", name: "Charlie" },
    ];
  }
}
