# ZORVIX — AI-Powered Learning & Career Development Platform

**Tagline:** *Discover Your Interest. Develop Your Skills. Build Your Future.*

## Architecture

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Framer Motion, Recharts, Axios, React Hook Form + Zod, Lucide React, i18next (UZB default, RUS, ENG), jsPDF.
- **Backend (`backend/`)**: NestJS, TypeScript, MongoDB + Mongoose, JWT Access/Refresh Auth, Google OAuth 2.0, Swagger (`/api/docs`), Socket.IO (`/ws`), OpenAI API (Chat, Whisper STT, TTS) with structured development mocks, Cloudinary with local storage fallback, Redis with in-memory fallback.

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env` in both `backend/` and `frontend/`:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and optionally `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CLOUDINARY_*`, `REDIS_URL`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### 2. Install & Run
```bash
# Backend
cd backend
npm install
npm run start:dev

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

### 3. Build & Test
```bash
# Backend build & integration tests
cd backend
npm run build
npm test

# Frontend TypeScript & Vite production build
cd frontend
npm run build
```
