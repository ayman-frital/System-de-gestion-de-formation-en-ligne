# MERN Learning Management System

Online learning platform with a Node.js + Express + MongoDB backend and a React + Tailwind frontend.

## Project Structure

```
project-root/
├── backend/
│   ├── config/          # MongoDB and app config
│   ├── controllers/     # Route handlers
│   ├── middleware/     # Auth, roles, error handling
│   ├── models/         # Mongoose schemas
│   ├── routes/         # API routes
│   ├── services/       # Business logic (e.g. certificate PDF)
│   ├── utils/          # Shared utilities
│   ├── uploads/        # Uploaded files (if used)
│   ├── server.js       # Entry point
│   ├── package.json
│   └── .env            # Environment variables (create from .env.example)
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── dashboards/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── README.md
└── .gitignore
```

## Prerequisites

- Node.js (v14+)
- MongoDB (local or Atlas)
- npm or yarn

## Quick Start

### Backend

```bash
cd backend
cp .env.example .env    # then edit .env with your values
npm install
npm run dev             # dev with nodemon; or npm start for production
```

Backend runs on `http://localhost:5000` by default. Set `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, etc. in `backend/.env`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` by default. Set `VITE_API_BASE_URL` (e.g. `http://localhost:5000`) if your API is on another origin.

## API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`
- **Users:** `GET/PUT /api/users/profile`, `GET /api/users` (admin)
- **Courses:** `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/:id`
- **Sections:** `GET /api/sections/course/:courseId`, `POST/PUT/DELETE /api/sections/:sectionId`
- **Lessons:** `GET /api/lessons/section/:sectionId`, `GET /api/lessons/:lessonId`, `POST/PUT/DELETE /api/lessons/:lessonId`
- **Enrollments:** `POST /api/enrollments/enroll`, `GET /api/enrollments/my-courses`, `PUT /api/enrollments/:courseId/progress`, etc.
- **Learning:** `GET /api/learning/courses/:courseId/lessons`, `POST /api/learning/lessons/:lessonId/complete`, etc.
- **Reviews:** `GET/PUT /api/reviews/course/:courseId`, `GET /api/reviews/course/:courseId/mine`
- **Certificates:** `GET /api/certificates/my-certificates`, `GET /api/certificates/course/:courseId/download`
- **Health:** `GET /api/health`

See `backend/` and any existing docs (e.g. AUTHENTICATION.md, COURSE_*.md) for details.

## License

MIT
