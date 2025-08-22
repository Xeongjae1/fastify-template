import js from "@eslint/js";
import typescript from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";
import prettierConfig from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import prettier from "eslint-plugin-prettier";

export default [
  // JavaScript 기본 설정
  js.configs.recommended,

  // 모든 파일에 대한 기본 설정
  {
    files: ["**/*.{js,mjs,cjs,ts}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
        global: "readonly",
        module: "readonly",
        require: "readonly",
        exports: "readonly",
      },
    },
    plugins: {
      import: importPlugin,
      prettier,
    },
    rules: {
      // 일반 규칙
      "no-console": "warn",
      "no-debugger": "error",
      "prefer-const": "error",
      "no-var": "error",
      "object-shorthand": "error",
      "prefer-arrow-callback": "error",
      "prefer-template": "error",
      "template-curly-spacing": "error",
      "arrow-spacing": "error",
      "comma-dangle": ["error", "always-multiline"],
      semi: ["error", "always"],
      quotes: ["error", "double", { avoidEscape: true }],

      // Import 규칙
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
          "newlines-between": "always",
          alphabetize: {
            order: "asc",
            caseInsensitive: true,
          },
        },
      ],
      "import/no-duplicates": "error",

      // Prettier 통합
      "prettier/prettier": "error",
    },
  },

  // TypeScript 파일 전용 설정
  {
    files: ["**/*.ts"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
        project: "./tsconfig.json",
      },
    },
    plugins: {
      "@typescript-eslint": typescript,
      import: importPlugin,
      prettier,
    },
    rules: {
      // 기본 JavaScript 규칙 비활성화 (TypeScript 규칙으로 대체)
      "no-unused-vars": "off",
      "prefer-const": "off", // TypeScript 버전 사용

      // TypeScript 규칙
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/no-var-requires": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-import-type-side-effects": "error",

      // Import 규칙
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
          "newlines-between": "always",
          alphabetize: {
            order: "asc",
            caseInsensitive: true,
          },
        },
      ],
      "import/no-duplicates": "error",

      // Prettier 통합
      "prettier/prettier": "error",
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./tsconfig.json",
        },
      },
    },
  },

  // JavaScript 파일 전용 설정
  {
    files: ["**/*.{js,mjs,cjs}"],
    rules: {
      "@typescript-eslint/no-var-requires": "off",
    },
  },

  // 타입 정의 파일 설정
  {
    files: ["**/*.d.ts"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "no-var": "off",
    },
  },

  // 설정 파일들 제외
  {
    files: ["**/*.config.{js,mjs,cjs}", "**/eslint.config.js"],
    rules: {
      "@typescript-eslint/no-var-requires": "off",
      "no-console": "off",
    },
  },

  // 데코레이터, 미들웨어, 유틸리티, 서비스, 타입 파일들에 대한 설정
  {
    files: [
      "**/*.decorator.ts",
      "**/decorators/**/*.ts",
      "**/middlewares/**/*.ts",
      "**/utils/**/*.ts",
      "**/services/**/*.ts",
      "**/types/**/*.ts",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },

  // Prettier 설정 (충돌 방지) - 마지막에 위치해야 함
  prettierConfig,

  // 무시할 파일들
  {
    ignores: [
      "dist/",
      "build/",
      "node_modules/",
      "coverage/",
      "**/*.log",
      ".env*",
      "**/.DS_Store",
      "**/Thumbs.db",
    ],
  },
];
