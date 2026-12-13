# Tahsin App: Modular Monolith (NestJS + Hexagonal Architecture)

A RESTful backend for **Tahsin App**, a management system for Qur'an reading (tahsin) classes: users and roles, classes and batches, schedules, enrollments, attendance, tasks, scores, and billing. This version is a **modular monolith** built with NestJS. Each business feature is a separate module, and inside each module the code follows **Hexagonal Architecture** (ports and adapters).

> **Thesis context.** This repository is one of two implementations of the same application compared in my bachelor thesis. It is the **modular monolith** version. The baseline layered monolith (Express) is here: [Arroziqi/monolith-paper-v.1.0](https://github.com/Arroziqi/monolith-paper-v.1.0). Both use (almost) the same Prisma data model so they can be compared on code quality and performance.

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime / language | Node.js, TypeScript |
| Framework | NestJS 11 (Express platform), `@nestjs/config` |
| ORM / database | Prisma 6, PostgreSQL |
| Validation | Zod (through custom validation pipes) |
| Password hashing | argon2 |
| Auth | UUID token on the `User` record, sent in the `X-API-TOKEN` header and checked by a global `AuthGuard` (`@Public()` decorator for open routes) |
| Tooling | ESLint, Prettier, Jest/Supertest (Nest scaffold), madge (dependency graph), SonarQube scanner config |

## Architecture

The application is split into **feature modules** (bounded contexts) that are wired together in `FeaturesModule`. Each feature has the same hexagonal layout:

- **domain/**: entities and **ports** (repository interfaces such as `ModuleRepositoryPort`), with no framework or Prisma code
- **application/**: services and one **use case** class per operation (create, get, get-all, update, delete)
- **infrastructure/**: **adapters** that implement the ports with Prisma (`persistence/`) and map between Prisma rows and domain entities (`mapper/`)
- **presentation/rest/**: NestJS controllers plus Zod DTO schemas and pipes
- **module/**: NestJS modules that bind each port to its adapter through an injection token (for example `MODULE_REPO_TOKEN` resolves to `ModuleRepositoryPersistence`)

```
.
├── prisma/
│   ├── schema.prisma            # data model (PostgreSQL)
│   └── seed.ts
├── src/
│   ├── main.ts                  # Nest bootstrap
│   ├── app/
│   │   ├── app.module.ts        # AppConfigModule + FeaturesModule + CommonModule
│   │   └── config/              # @nestjs/config setup (PORT, DATABASE_URL)
│   ├── common/                  # shared kernel
│   │   ├── constants/           # BASE_PATH, header keys, DI tokens
│   │   ├── decorators/          # @Public(), @User()
│   │   ├── interceptors/        # logging interceptor
│   │   ├── pipes/               # validation pipe
│   │   ├── services/            # Prisma, crypto (hasher/token), logger, validation
│   │   └── types/ utils/
│   └── features/
│       ├── features.module.ts   # imports all feature modules, registers the global AuthGuard
│       ├── auth/
│       ├── users/
│       ├── registration/
│       ├── courses/
│       │   ├── domain/          # entities/, ports/
│       │   ├── application/     # service/, usecase/
│       │   ├── infrastructure/  # persistence/, mapper/
│       │   ├── presentation/    # rest/controller, rest/dto-schema
│       │   └── module/
│       ├── scheduling/
│       ├── teaching/
│       ├── evaluation/
│       └── payment/
├── test/                        # Jest e2e config (Nest scaffold)
├── graph.png / auth.png / auth-users.png   # module dependency graphs (madge)
├── structure.txt
└── sonar-project.properties
```

## Main Features / Modules

Every resource exposes `POST /create`, `GET /get/:id`, `GET /getAll`, `PATCH /update`, and `DELETE /delete/:id` under `${BASE_PATH}/<resource>`. All routes except login/register require a valid `X-API-TOKEN`.

| Feature module | Resources |
| --- | --- |
| `auth` | register, login, logout |
| `users` | user, admin, teacher, student |
| `registration` | batch, class, enrollment |
| `courses` | module, component |
| `scheduling` | schedule, day, time |
| `teaching` | task, attendance |
| `evaluation` | level, score, student status |
| `payment` | bill, transaction, transaction type, transaction status, bank account, class price |

## Getting Started

### Prerequisites

- Node.js and npm
- A running PostgreSQL instance

### Environment variables

Create a `.env` file in the project root (it is git-ignored) and set:

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `PORT` | HTTP port (defaults to `3000`) |
| `BASE_PATH` | Route prefix for all controllers (for example `/api`) |

### Run

```bash
npm install
npx prisma db push          # no migrations folder in this repo, so sync the schema directly
npx prisma db seed          # optional: seed sample data (prisma.seed in package.json)

npm run start:dev           # watch mode
# or
npm run build && npm run start:prod
```

Other scripts: `npm run start`, `npm run start:debug`, `npm run lint`, `npm run format`, `npm test`, `npm run test:e2e`, `npm run test:cov`.

## Evaluation

This modular monolith was compared with the [baseline monolith](https://github.com/Arroziqi/monolith-paper-v.1.0) on code quality (SonarQube maintainability analysis; `sonar-project.properties` is included) and on performance (load testing with Apache JMeter). The results and how they were measured are written up in the thesis. They are not stored in this repository.

## Mapping: Prisma Models to Feature Folders

This is the planning map used to split the Prisma models into feature folders (translated from the original Indonesian notes). The implemented code differs in a few places: `Class` lives in `registration`, `Level` in `evaluation`, `Batch` in `registration`, and the `leveling`, `announcement`, and `reporting` folders have not been built.

### `features/auth/`

> Login, register, tokens, and basic authentication

**Models:**

- `User` (also used by other features, but login is handled here)

### `features/users/`

> Account and profile management: Admin, Teacher, Student

**Models:**

- `Admin`
- `Teacher`
- `Student`
- `User` (shared, related to all three)

### `features/registration/`

> Initial registration and class grouping

**Models:**

- `Enrollment`
- `Student` (relation at registration time)
- `Class`

### `features/courses/`

> Managing classes, modules, components, and class teachers

**Models:**

- `Class`
- `Module`
- `Component`
- `Teacher` (relation to Module and Task)

### `features/scheduling/`

> Scheduling classes and meetings

**Models:**

- `Schedule`
- `Day`
- `Time`

### `features/teaching/`

> Day-to-day activities such as tasks and attendance

**Models:**

- `Task`
- `Attendance`
- `AttendanceStatus` (enum)

### `features/evaluation/`

> Assessment and final scores

**Models:**

- `Score`
- `StudentStatus`

### `features/payment/`

> Bills, transactions, bank accounts

**Models:**

- `Bill`
- `Transaction`
- `TransactionType`
- `TransactionStatus`
- `BankAccount`
- `ClassPrice`

### `features/leveling/` *(or `features/master-data/` for a more general name)*

> Master data such as levels and batches

**Models:**

- `Level`
- `Batch`

### `features/announcement/`

> Announcements and events (not in the schema yet, but part of the feature set)

### `features/reporting/`

> Reports and dashboards

**Models:**

- Nothing specific; it will mostly aggregate data from `Score`, `Attendance`, `Transaction`, and so on.

### Example structure inside one feature (`features/courses/`)

```
features/
└── courses/
    ├── domain/
    │   ├── entities/
    │   │   ├── class.entity.ts
    │   │   ├── module.entity.ts
    │   │   └── component.entity.ts
    │   ├── services/
    │   │   └── course.service.ts
    │   └── ports/
    │       ├── course-repository.port.ts
    │       └── module-factory.port.ts
    ├── application/
    │   └── use-cases/
    │       ├── create-class.use-case.ts
    │       ├── add-module.use-case.ts
    │       └── assign-teacher.use-case.ts
    ├── infrastructure/
    │   └── persistence/
    │       ├── prisma-class.repository.ts
    │       └── prisma-module.repository.ts
    └── presentation/
        └── rest/
            ├── course.controller.ts
            └── dto/
                └── create-class.dto.ts
```

### Shared folder `common/`

Used for:

- the global Prisma service
- `BaseEntity`, `BaseService`, `BaseController` (optional)
- guards, middleware, interceptors
- mapping helpers: snake_case to camelCase
- shared enums (for example, `AttendanceStatus` can be redeclared in the domain)
