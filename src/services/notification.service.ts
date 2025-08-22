import type { FastifyInstance } from "fastify";

import { Inject, Service } from "@/utils/auto-register-services";

import { DatabaseService } from "./database.service";
import { ExampleService } from "./example.service";

@Service("NotificationService")
export class NotificationService {
  constructor(
    private app: FastifyInstance,
    @Inject("ExampleService") private exampleService: ExampleService,
    @Inject("DatabaseService") private databaseService: DatabaseService
  ) {}

  async sendWelcomeNotification(userId: string): Promise<void> {
    this.app.log.info({ userId }, "NotificationService: Sending welcome notification");

    // DatabaseService로 사용자 정보 가져오기
    const user = await this.databaseService.findUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // ExampleService로 메시지 처리
    const message = await this.exampleService.processData(
      `Welcome ${user.name}! Thanks for joining us.`
    );

    // 실제로는 이메일/SMS 전송
    this.app.log.info({ userId, message }, "Welcome notification sent");
  }

  async sendBulkNotification(message: string): Promise<void> {
    this.app.log.info("NotificationService: Sending bulk notification");

    // 모든 사용자 가져오기
    const users = await this.databaseService.getAllUsers();

    // 메시지 처리
    const processedMessage = await this.exampleService.processData(message);

    // 각 사용자에게 알림 전송
    for (const user of users) {
      this.app.log.debug({ userId: user.id, message: processedMessage }, "Sending notification");
      // 실제 알림 전송 로직
    }
  }
}
