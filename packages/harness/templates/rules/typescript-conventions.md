# TypeScript & Node.js Engineering Rules

1. Maintain strict TypeScript compilation (`strict: true`). No `any` in our own code; where a framework API returns `any` (e.g. NestJS `app.getHttpServer()`), contain it at that boundary with one typed cast instead of letting it spread.
2. Keep modules small, cohesive, and testable with explicit interfaces.
3. Run typecheck, build, and automated tests before finalizing any stage.
