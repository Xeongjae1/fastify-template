# Fastify TypeScript Boilerplate

재사용 가능한 Fastify + TypeScript 보일러플레이트로 의존성 자동 주입, 데코레이터 기반 라우팅, 구조화된 로깅을 제공합니다.

## 주요 특징

- **자동 의존성 주입**: 서비스와 컨트롤러 자동 등록 및 의존성 해결
- **데코레이터 기반**: `@Controller`, `@Service` 데코레이터로 간편한 개발
- **타입 안전성**: TypeScript + Zod 스키마 검증
- **구조화된 로깅**: Pino 로거와 요청 추적
- **실시간 통신**: WebSocket 지원
- **자동 문서화**: Swagger/OpenAPI 자동 생성
- **보안**: Rate limiting, CORS, Helmet 기본 적용

## 설치 및 실행

```bash
# 의존성 설치
pnpm install

# 환경변수 설정
cp .env.example .env

# 개발 서버 실행
pnpm dev

# 빌드
pnpm build

# 프로덕션 실행
pnpm start

# 코드 품질 검사
pnpm check-all
```

## 프로젝트 구조

```
src/
├── app.ts                          # Fastify 앱 설정
├── server.ts                       # 서버 시작점
├── config/
│   └── env.ts                      # 환경변수 검증
├── controllers/
│   ├── example.controller.ts       # 예시 컨트롤러
│   └── health.controller.ts        # 헬스체크
├── decorators/
│   └── controller.decorator.ts     # 컨트롤러 데코레이터
├── middlewares/
│   ├── cors.middleware.ts          # CORS 설정
│   ├── error.middleware.ts         # 전역 에러 핸들러
│   ├── rate-limit.middleware.ts    # Rate limiting
│   └── validation.middleware.ts    # 검증 미들웨어
├── plugins/
│   └── websocket.ts                # WebSocket 플러그인
├── services/
│   ├── example.service.ts          # 예시 서비스
│   ├── database.service.ts         # 데이터베이스 서비스
│   ├── notification.service.ts     # 알림 서비스
│   └── websocket.service.ts        # WebSocket 서비스
├── types/
│   └── index.ts                    # 타입 정의
└── utils/
    ├── auto-register-controllers.ts # 컨트롤러 자동 등록
    ├── auto-register-services.ts   # 서비스 자동 등록
    ├── logger.ts                   # 로거 설정
    └── validation.ts               # 검증 유틸리티
```

## 환경변수

```env
NODE_ENV=development
PORT=3000
HOST=0.0.0.0
LOG_LEVEL=debug

# CORS
CORS_ORIGIN=*

# Rate Limiting
RATE_LIMIT_MAX=10
RATE_LIMIT_WINDOW=60000
```

## API 엔드포인트

- `GET /health` - 서버 상태 확인
- `GET /docs` - Swagger API 문서
- `GET /example` - 예시 데이터 조회
- `GET /example/users` - 사용자 목록
- `POST /example/users` - 사용자 생성
- `POST /example/notifications` - 알림 전송

## 새로운 서비스 추가

### 1. 서비스 파일 생성

```typescript
// src/services/your-service.service.ts
import { Service, Inject } from "@/utils/auto-register-services";
import type { FastifyInstance } from "fastify";

@Service("YourService")
export class YourService {
  constructor(
    private app: FastifyInstance,
    @Inject("ExampleService") private exampleService: ExampleService
  ) {}

  async doSomething(): Promise<string> {
    this.app.log.info("YourService: Doing something...");
    return "Done!";
  }
}
```

### 2. 컨트롤러에서 사용

```typescript
// src/controllers/your.controller.ts
@Controller("/your")
export class YourController {
  constructor(private app: FastifyInstance) {}

  @Get("/")
  async getYourData(request: FastifyRequest, reply: FastifyReply) {
    const result = await this.app.yourService.doSomething();
    return reply.send({ success: true, data: result });
  }
}
```

## 새로운 컨트롤러 추가

```typescript
// src/controllers/api.controller.ts
import { Controller, Get, Post, Schema } from "@/decorators/controller.decorator";

@Controller("/api")
export class ApiController {
  constructor(private app: FastifyInstance) {}

  @Get("/data")
  @Schema({
    description: "Get API data",
    tags: ["api"],
    response: {
      200: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          data: { type: "array" }
        }
      }
    }
  })
  async getData(request: FastifyRequest, reply: FastifyReply) {
    // 로직 구현
  }
}
```

## 의존성 주입 시스템

### 서비스 등록
- `@Service("ServiceName")` 데코레이터로 서비스 등록
- 생성자에 의존성 주입
- 싱글톤 패턴 자동 적용

### 의존성 해결 순서
1. `@Inject("ServiceName")` 명시적 토큰
2. 타입 이름으로 자동 해결
3. Fastify 인스턴스에서 찾기

### 컨트롤러에서 서비스 사용
```typescript
this.app.serviceName.method()
```

## 로깅

### 로거 타입
- `app.log`: Fastify 통합 로거
- `request.log`: 요청별 컨텍스트 포함
- `logger`: 독립 로거 (전역 사용)

### 사용 예시
```typescript
// 구조화된 로깅
request.log.info({ userId, action }, "User action performed");

// 에러 로깅
request.log.error({ error }, "Operation failed");
```

## WebSocket

WebSocket 서비스는 자동으로 등록되며 실시간 통신을 지원합니다.

```typescript
// 클라이언트 연결
ws://localhost:3000/ws

// 브로드캐스트
this.app.websocketService.broadcast({
  type: "notification",
  data: { message: "Hello!" },
  timestamp: Date.now()
});
```

## 코드 품질

### Linting & Formatting
```bash
pnpm lint        # ESLint 검사
pnpm lint:fix    # 자동 수정
pnpm format      # Prettier 포맷팅
```

### TypeScript
```bash
pnpm type-check  # 타입 검사
```

## 배포

```bash
# 프로덕션 빌드
pnpm build

# 프로덕션 환경변수 설정
NODE_ENV=production
LOG_LEVEL=warn

# 실행
pnpm start
```

## 확장성

이 보일러플레이트는 다음과 같은 확장이 용이합니다:

- 새로운 서비스/컨트롤러 추가
- 데이터베이스 연동 (Prisma, TypeORM 등)
- 인증/인가 시스템
- 파일 업로드
- 캐싱 (Redis)
- 작업 큐 (Bull, Agenda)

## 라이센스

MIT
