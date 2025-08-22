# ILP Backend (Node.js + TypeScript + MongoDB)

Production‑ready Express API for the Immersive Learning Portal front‑end (Vite + React).

## Quick start

```bash
# 1) copy env and fill values
cp .env.example .env

# 2) install deps
npm i

# 3) dev
npm run dev
```

### Required env

- `MONGODB_URI` – your MongoDB connection string
- `JWT_SECRET` – long random string
- `CORS_ORIGIN` – front‑end origin (e.g. http://localhost:5173)

> Health check: `GET /health`

## API (initial)

Auth
- `POST /api/auth/register` `{ name, email, password }`
- `POST /api/auth/login` `{ email, password }`

Users
- `GET /api/users/me` (Bearer token)
- `PUT /api/users/me` `{ name }`

Courses
- `GET /api/courses`
- `GET /api/courses/:id`
- `POST /api/courses` (create)
- `PUT /api/courses/:id` (update)

Quizzes
- `GET /api/quizzes`
- `GET /api/quizzes/:id`
- `POST /api/quizzes/:id/attempts` `{ answers: number[] }` (auth)

Support
- `POST /api/support` `{ subject, message }` (auth)
- `GET /api/support/mine` (auth)

### Notes

- Validation via `zod`
- Error handling middleware and 404s
- Rate limiting, Helmet, CORS
- JWT in `Authorization: Bearer <token>`
- Models: `User`, `Course`, `Quiz`, `Attempt`, `SupportTicket`
- Pass rule: 60% correct

### Front‑end integration

Update your front‑end API client to point to the server base URL (e.g. `http://localhost:4000`). Typical flows:
- Register/Login -> store JWT in memory or `localStorage`
- Fetch courses and quizzes for pages (`/Explore`, `/Quizzes`, `/QuizDetails/:id`)
- Submit attempt from quiz page with `answers: number[]`
- Create support tickets from `/Support` page
# immerse-back
# immerse-back
