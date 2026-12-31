# Taskio

Taskio is a web app for managing tasks and tracking daily habits. You can plan your week in a list, move tasks across a Kanban board, and see which days have the most work due.

## Features

- Set priorities and due dates. Search tasks or filter them by status, priority, and date range.
- Drag tasks between To Do, In Progress, and Done.
- Keep photos, voice notes, and journal entries with the task they belong to.
- Check off habits each day and track your streaks.
- Review completed tasks, overdue work, and upcoming deadlines.

## How it works

The [React client](client/src) uses TypeScript, Vite, Tailwind CSS, and React Query. It talks to an [Express API](src/server.ts) written in TypeScript. The API runs on Node.js and uses `pg` to query PostgreSQL.

Each habit check-in is stored in a separate row. A unique constraint on `(habit_id, completed_date)` keeps the same day from counting twice. For task attachments, Cloudinary stores the file and PostgreSQL stores its URL and details.

## Run locally

You'll need Node.js, npm, and a PostgreSQL database with SSL enabled. A Neon database works with the current connection settings.

### 1. Install dependencies

```sh
git clone https://github.com/Aaditya7171/taskio.git
cd taskio
npm install
npm --prefix client install
```

### 2. Configure the API

Create a `.env` file in the project root. Replace the database URL and use a different random value for each secret.

```dotenv
DATABASE_URL=postgresql://user:password@host:5432/taskio
JWT_SECRET=replace_with_a_random_value
SESSION_SECRET=replace_with_another_random_value
PORT=5000
FRONTEND_URL=http://localhost:5173
```

### 3. Start the API and the client

From the project root, create the database tables and start the API.

```sh
npm run migrate
npm run dev
```

Open a second terminal in the project root and start the client.

```sh
npm --prefix client run dev
```

Open [Taskio](http://localhost:5173) and register with an email address and password. You can check that the API is running at [localhost:5000/health](http://localhost:5000/health).

### Optional services

- **File uploads** require `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the root `.env`.
- **Account emails** use SendGrid. Set `SENDGRID_API_KEY` and update `FROM_EMAIL` in the [email service](src/services/emailService.ts) to a verified sender.
- **Google sign-in** uses Firebase Authentication with server-side ID token verification. The client configuration lives in [firebase.ts](client/src/config/firebase.ts), and the API requires `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` in the root `.env` (keep these backend-only, never in `client/.env`).

## API examples

These routes require an `Authorization: Bearer <token>` header.

| Request | What it does |
| --- | --- |
| `GET /api/tasks?status=in_progress&priority=high` | List high-priority tasks in progress |
| `POST /api/tasks` | Create a task |
| `POST /api/journals/tasks/:taskId` | Add a journal entry to a task |
| `POST /api/habits/:id/complete` | Record a habit check-in |
| `GET /api/analytics/workload` | Get upcoming and overdue work |