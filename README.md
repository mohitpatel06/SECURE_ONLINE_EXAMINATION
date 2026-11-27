# Secure Online Examination System

Full-stack online examination platform (React + Vite + Tailwind, Node + Express, MongoDB) built as a college major project.

> **Current status: Phase 1 of 8.** Only the architecture and the public landing page exist.
> Sign-in, registration and the admin portal are placeholder pages until Phase 2.

## Project structure

```
secure-online-examination-system/
├── frontend/                 React + Vite + Tailwind
│   └── src/
│       ├── api/              fetch wrapper for the backend
│       ├── components/       layout/, landing/, ui/, common/
│       ├── config/           app name and branding
│       ├── hooks/
│       ├── pages/
│       └── utils/
├── backend/                  Express REST API
│   ├── src/
│   │   ├── config/           environment loading
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/           Mongoose schemas (Phase 2+)
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── tests/
├── README.md
└── .gitignore
```

## Requirements

- Node.js 18 or newer
- MongoDB (needed from Phase 2 onward; not used yet)

## Run it locally

Open two terminals.

**Backend**

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev                 # http://localhost:5000, check http://localhost:5000/api/health
```

**Frontend**

```bash
cd frontend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

The frontend proxies `/api` to `http://localhost:5000` in development.

## Tests

```bash
cd backend
npm test                    # health endpoint and 404 handling
```

Frontend tests are added in a later phase.

## Branding

Edit `frontend/src/config/app.js` to change the application name or to show an institution name in the footer.
Also update the `<title>` in `frontend/index.html`.

## Security notes

- Real `.env` files are ignored by Git; only `.env.example` files are committed.
- Secrets (database URI, JWT secret, email keys) live only in `backend/.env`.
- The `/secure-admin-portal` route is not linked from the public site, but obscurity is not the protection: every admin API is checked by backend authorization (Phase 2).

## Build phases

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Architecture, app shell, landing page | Done |
| 2 | Database, student and admin authentication | Pending |
| 3 | Student approval and profile management | Pending |
| 4 | Question bank and Excel import | Pending |
| 5 | Exam creation and scheduling | Pending |
| 6 | Exam interface, timer, answer saving | Pending |
| 7 | Evaluation, results, exports | Pending |
| 8 | Analytics, activity monitoring, security checks, polish | Pending |
