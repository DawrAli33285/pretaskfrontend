# Production Order Dashboard

A simplified module for SuDu AI's ERP platform. Manufacturing managers can view, create, and update production orders. It includes a Vue 3 frontend, a Node/Express REST API, MongoDB storage, JWT authentication, and a mock AI priority score.

- **Live demo:** _add URL here if deployed, otherwise delete this line_
- **Repository layout:** `backend/` (Express API) and `vue-project/` (Vue 3 app)

## Features

- List production orders (Order ID, Product Name, Quantity, Status, Due Date) with server-side pagination
- Create an order (product name, numeric quantity, date picker)
- Update order status (Pending <-> In Progress, plus Complete)
- JWT authentication: register, login, and every `/api/orders` route is protected (optional task)
- Priority score (0-100) per order, based on quantity and due date (optional task)
- Responsive layout and accessibility basics (labels, ARIA, keyboard navigation, visible focus)

## Tech choices and why

| Choice | Why |
| --- | --- |
| Vue 3 (`<script setup>`, plain JS) | Preferred by the task. The Composition API keeps components small and testable. |
| Pinia | Official Vue state manager. Less boilerplate than Vuex, with straightforward testing. |
| Native `fetch` | The API surface is three endpoints, so an HTTP library would be an unnecessary dependency. |
| Express | Recommended by the task. Minimal, well understood, easy to split into services later. |
| MongoDB + Mongoose | Document model fits orders, schema validation lives in the model, and indexes and replica sets give a clear scaling path. |
| `jsonwebtoken` + `bcryptjs` | Stateless auth, so the API can scale horizontally without shared sessions. Passwords are stored only as bcrypt hashes. |
| Jest + Supertest | Integration tests exercise the real Express app, middleware, and database through HTTP. |
| Vitest + Vue Test Utils | Native to Vite, so no extra transform config. |
| `dotenv`, `cors` | Environment-based config and browser access from the Vite dev origin. |

## Architecture overview

```
 Browser (Vue 3 + Pinia)
        |  HTTPS / JSON, Authorization: Bearer <JWT>
        v
 Express API
   index.js: cors -> express.json -> routes -> notFound -> errorHandler
   /api/auth/*    public   (register, login)
   /api/orders/*  protected by auth middleware
        |
   routes -> validators (middleware) -> controllers -> Mongoose models
        |
        v
     MongoDB (orders, users)
```

**Backend layers**

- `routes/` maps URLs to controllers and attaches validators.
- `middlewares/` holds the JWT guard, input validators, and the central error handler.
- `controller/` holds the request handlers and business flow.
- `models/` holds the Mongoose schemas and the DB connection.
- `utils/` holds config, `AppError`, and the priority calculation (a pure function).

**Frontend layers**

- `stores/` (Pinia): `auth` for the session token, `orders` for the list, pagination, create, and status update.
- `api/http.js`: a single fetch wrapper that attaches the token and normalizes errors.
- `components/`: `AuthForm`, `OrderForm`, `OrderTable`. `OrderTable` is purely presentational and emits events.

## Data model

**Order**

| Field | Type | Rules |
| --- | --- | --- |
| `productName` | String | required, trimmed, max 150 chars |
| `quantity` | Number | required, whole number, >= 1 |
| `status` | String | `Pending`, `In Progress`, or `Completed` (default `Pending`) |
| `dueDate` | String `YYYY-MM-DD` | required, valid calendar date |
| `createdAt`, `updatedAt` | Date | automatic |

Indexes: `status`, `dueDate`, `createdAt`. `priorityScore` is computed on read, not stored, so it stays accurate as the due date approaches.

**User**: `email` (unique, lowercase), `passwordHash`. The hash is never returned in API responses.

## API

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | no | Create account, returns `{ user, token }` |
| POST | `/api/auth/login` | no | Returns `{ user, token }` |
| GET | `/api/orders?page=1&limit=20&status=Pending` | yes | Paginated list: `{ data, meta: { total, page, limit, totalPages } }` |
| POST | `/api/orders` | yes | Body: `{ productName, quantity, dueDate }`, returns 201 |
| PATCH | `/api/orders/:id` | yes | Body: `{ status }` |
| GET | `/api/health` | no | Health check |

Errors use consistent JSON: `{ "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.

- `400` validation or malformed input, `401` missing or invalid token or bad credentials, `404` unknown order or route, `409` duplicate email, `500` unexpected error (details are logged, not leaked).

## Priority score (mock AI feature)

`score = round(0.6 * urgency + 0.4 * volume)`, on a 0-100 scale.

- **urgency:** 100 if due today or overdue, decaying linearly to 0 at 30 or more days away
- **volume:** `min(quantity / 1000, 1) * 100`
- Completed orders score 0.

It is deliberately a transparent heuristic. The function is pure and isolated in `backend/utils/priority.js`, so it can later be replaced by a trained model or an external service without touching controllers.

## Setup

**Prerequisites:** Node.js 20 or newer, and MongoDB running locally (or a MongoDB Atlas URI).

### Backend

```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm run dev            # http://localhost:5000
```

`backend/.env`:

```
PORT=5000
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=1d
MONGO_URI=mongodb://127.0.0.1:27017/sudu_erp
```

### Frontend

```bash
cd vue-project
npm install
cp .env.example .env
npm run dev            # http://localhost:5173
```

`vue-project/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

Start the backend first, open the frontend, register an account, and create your first order.

## Testing

```bash
cd backend && npm test        # Jest + Supertest, 15 tests
cd vue-project && npm test    # Vitest + Vue Test Utils, 2 tests
```

**Strategy**

- **Unit tests (backend):** the priority function is tested in isolation. Closer due date raises priority, larger quantity raises priority, overdue orders hit the ceiling, and completed orders score 0.
- **Integration tests (backend):** Supertest drives the real Express app against a real MongoDB. They cover:
  - auth protection (no token, bad token, valid login)
  - order creation and validation (non-positive quantity, invalid calendar date, blank name)
  - pagination and status filtering
  - status updates, invalid status, and 404 for unknown orders
- **Component test (frontend):** `OrderTable` renders one row per order and emits the correct `update-status` event.
- **Isolation:** backend tests use a separate `sudu_erp_test` database (override with `MONGO_TEST_URI`), dropped before and after the run, so real data is never touched. MongoDB must be running.
- **Note on the Jest script:** the backend test script runs Jest with `--experimental-vm-modules`. On Node 24, the MongoDB driver's connection handshake failed inside Jest's default sandbox, and this flag resolved it. The frontend script uses `--environment jsdom` so DOM APIs are available.

## Scalability approach

The design assumes thousands of orders now and many more later.

**Already in the code**

- Pagination with a capped page size (max 100), so no request returns an unbounded list
- Indexes on `status`, `dueDate`, `createdAt` for filtering and sorting
- Stateless JWT auth, so any API instance can serve any request
- Computed fields and validation kept in pure functions and middleware, which makes them easy to extract

**Next steps for production load**

- **Cursor pagination:** replace `skip/limit` with `_id` or `createdAt` cursors so deep pages stay fast
- **Caching:** put Redis in front of hot reads (list queries, dashboard counts) with short TTLs, invalidated on writes
- **Horizontal scaling:** run multiple stateless API instances behind a load balancer (Nginx or a cloud LB)
- **Database:** MongoDB replica set for high availability and read scaling, and sharding by date or tenant if volume demands it
- **Rate limiting and security headers** (`express-rate-limit`, `helmet`) at the edge
- **Observability:** structured logging, request IDs, metrics, and health checks for orchestration

### Path to microservices

1. **Extract Order Service**: own the `orders` collection and the order endpoints. Other services never read its database directly.
2. **Extract Auth/Identity Service**: issues JWTs. Other services only verify tokens with the shared public key (move from HS256 to RS256).
3. **API Gateway**: single entry point handling routing, auth verification, and rate limiting.
4. **Event bus** (Kafka, RabbitMQ, or Redis Streams): the Order Service publishes `order.created` and `order.status_changed`. Inventory, scheduling, notification, and AI priority services subscribe asynchronously.
5. **Priority Service**: the heuristic becomes a model-backed service consuming order events and exposing scores, with the heuristic as a fallback.

The current layering (routes, controllers, models, pure utilities) maps directly onto these boundaries, so extraction is mostly moving folders and replacing in-process calls with HTTP or events.

## Assumptions

- Registration is open so reviewers can try the app. In production, accounts would be admin-provisioned with roles (manager, operator, admin).
- All authenticated users can see and edit all orders. There is no per-user or per-tenant ownership.
- Status flow: Pending <-> In Progress as required, plus a Complete action so the third status is reachable. The API accepts any of the three valid statuses and does not enforce transition order.
- Due dates are calendar dates without time zones, stored as `YYYY-MM-DD` to avoid timezone drift from the date picker. Past due dates are allowed, because they represent overdue work.
- The Order ID column shows the last 6 characters of the MongoDB ObjectId, with the full ID in the hover title.
- Quantity is a whole number of units.
- The JWT is stored in `localStorage` for simplicity. A production version would use httpOnly cookies with CSRF protection.

## How this supports SuDu AI's goal of automating 80% of routine operations

Every day, production planners spend hours deciding which jobs to start first, chasing status updates, and re-sorting spreadsheets. This dashboard replaces that manual coordination with a single live view. Every order's status is tracked in one place, and the system automatically ranks orders by urgency and size, so managers see what needs attention first without having to work it out. That ranking is the first step of an AI layer that can later schedule work, flag delays before they happen, and trigger purchasing or shipping without anyone asking. By removing the repetitive tracking and prioritizing work, managers spend their time on exceptions and decisions, which is how we get toward automating the large majority of routine operations. It is built on a secure, scalable foundation, so it can grow with the factory.

## Deployment (optional)

- **Frontend:** Vercel or similar. Set `VITE_API_URL` to the deployed backend's `/api` URL.
- **Backend:** Render or similar. Set `MONGO_URI` (MongoDB Atlas), `JWT_SECRET`, and `PORT`.

---

# AI Usage Log

I used Claude (Anthropic) as a coding assistant throughout this task, to generate boilerplate, debug environment problems, and structure documentation. Prompts below are my exact messages. Long pasted terminal output is shortened to its key lines, marked `[...]`. Where a response was a full set of source files, the **Output** field names the files it produced, and the final reviewed versions are the code in this repository. For each interaction I note what I kept and what I changed.

### 1. Backend generation

**Prompt:**

> give me the schema backend controller routes jest test files index.js and middleware
> in index.js use cors and express.json middlewares with the middleware to protect the routes as mentioned in the task
> this is the folder structure i have in my nodejs expressjs backend
> [PowerShell directory listing of `controller`, `middlewares`, `models`, `node_modules`, `routes`, `index.js`, `package.json`]
> keep in mind i will use mongodb innstead of sqllite
>
> (I also attached the full pre-task document.)

**Output:** A complete Express backend on MongoDB with Mongoose: models (`Order`, `User`), controllers, routes, JWT auth middleware, validators, error handler, `utils/priority.js`, `index.js`, and Jest + Supertest tests, plus an install command and `package.json` scripts.

**How I used it:** Used as the base of the `backend/` folder (layering, validation approach, JWT guard, priority formula, test structure). I created the files, merged the `package.json` changes, and ran it locally.

### 2. PowerShell install error

**Prompt:**

> PS D:\pretaskk\backend> npm i express cors sequelize sqlite3 bcryptjs jsonwebtoken dotenv && npm i -D jest supertest nodemon
> At line:1 char:67 [...] The token '&&' is not a valid statement separator in this version.

**Output:** Explained that Windows PowerShell 5.1 does not support `&&`, and gave a `;`-separated command and a `mkdir utils, tests` command.

**How I used it:** Ran the corrected command as given.

### 3. Switch from SQLite to MongoDB

**Prompt:**

> i will use mongodb as db not sqllite

**Output:** A migration to Mongoose, shown as before/after changes: new `models/db.js`, `Order.js`, `User.js`, `models/index.js`, controller query changes (`find`, `findById`, `countDocuments`), ObjectId validation, Mongoose error mapping in the error handler, `MONGO_URI` config, and `mongodb-memory-server` for tests.

**How I used it:** Adopted the Mongoose schemas and controller changes. The in-memory test approach was later dropped (entry 8).

### 4. Full MongoDB backend (consolidated)

**Prompt:**

> give me the schema backend controller routes jest test files index.js and middleware
> in index.js use cors and express.json middlewares with the middleware to protect the routes as mentioned in the task
> this is the folder structure i have in my nodejs expressjs backend [directory listing]
> keep in mind i will use mongodb innstead of sqllite

**Output:** The complete backend again, in final MongoDB form: all models, middlewares (`auth`, `validators`, `errorHandler`), controllers, routes, `index.js`, `utils/*`, and both Jest test files, plus README notes.

**How I used it:** This is the base of the `backend/` folder. I created the files, merged the `package.json` changes, and ran it locally.

### 5. Vue frontend

**Prompt:**

> now i have created a vue.js project i have my app.vue and main.js give me the necessary packages and code i am using vue.js with js not typescript keep in mind dont give anything extra more than whats not in the pre task i also want to complete optional tasks as well
> [PowerShell directory listing of `vue-project`]

**Output:** Vue 3 + Pinia code in plain JS: `main.js`, `App.vue`, `api/http.js`, `stores/auth.js`, `stores/orders.js`, `AuthForm.vue`, `OrderForm.vue`, `OrderTable.vue`, one Vue Test Utils test, `vitest.config.js`, and the `.env` and install commands.

**How I used it:** Used as the frontend base. I kept native `fetch` instead of adding an HTTP library, matching the "nothing extra" requirement, and removed the unused scaffold components.

### 6. Vite "template or script required" error

**Prompt:** (pasted terminal log)

> [...] [vite] Internal server error: At least one <template> or <script> is required in a single file component. D:/pretaskk/vue-project/src/components/AuthForm.vue [...] (same error for OrderTable.vue and OrderForm.vue)

**Output:** Diagnosed that the three component files were empty (created but not saved with content), and gave a PowerShell command to list file sizes, plus a note not to run `npm audit fix --force`.

**How I used it:** Pasted the code into the empty files and saved. The error cleared.

### 7. Running the test suites

**Prompt:**

> now lets use jest to test backend and lets run vue frntend testa s well

**Output:** Commands for running both suites, expected results, and a testing-strategy summary for this README.

**How I used it:** Ran both commands. The strategy summary became the Testing section above, edited to match what I actually ended up running.

### 8. This README

**Prompt:**

> write A `README.md` with ai usage log

**Output:** The first draft of this README: setup, tech choices, architecture, API, scalability and microservices path, assumptions, the stakeholder paragraph, and this log structure.

**How I used it:** Reviewed the content against the actual code and test results, filled in repository-specific details, and edited the wording before submitting.

---

## Reflection on AI use

AI sped up boilerplate and environment debugging, which let me spend the time on design decisions. Those decisions were mine: choosing MongoDB over SQLite, storing due dates as date-only strings, computing the priority score on read, keeping the frontend free of extra dependencies, and deciding to test against a real database instead of mocks. I verified the generated code by running it. Both test suites pass locally, and AI-suggested fixes that did not work (pinning the MongoDB binary, the in-memory server, the Jest sandbox flags in their first form) were replaced rather than left in. Review of security-sensitive parts (password hashing, JWT handling, input validation) was done by me, and the known production gaps are listed under Assumptions.
