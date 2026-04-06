# Repository Guidelines

## Project Structure & Module Organization
This repository is split into two apps:
- `frontend/`: Vite + React client. Main entry is `src/main.jsx`, routing lives in `src/App.jsx`, reusable UI is under `src/components/`, page-level screens are under `src/pages/`, and static assets live in `src/assets/` or `public/`.
- `backend/`: FastAPI service in `main.py`, including REST endpoints under `/api/*` and a WebSocket endpoint at `/ws/draw/{room_id}`.

Keep frontend and backend changes scoped to their own folders. Put new React components in `frontend/src/components` and new API handlers in `backend/main.py` only until the backend is modularized.

## Build, Test, and Development Commands
Frontend commands run in `frontend/`:
- `npm install`: install frontend dependencies.
- `npm run dev`: start the Vite dev server.
- `npm run build`: create a production build in `dist/`.
- `npm run lint`: run ESLint.
- `npm run preview`: preview the production build locally.

Backend commands run in `backend/`:
- `python -m uvicorn main:app --reload`: start the FastAPI server on port 8000.
- `python main.py`: run the same app through the script entrypoint.

## Coding Style & Naming Conventions
Frontend uses ES modules, JSX, and 2-space indentation. Prefer PascalCase for React components and page files (`HomePage.jsx`), camelCase for functions and variables, and colocate related styles in existing CSS files.

Backend follows Python conventions: 4-space indentation, snake_case for functions, and clear constant names for mock data (`HOME_SUMMARY`, `SHOP_ITEMS`). Keep imports at the top.

Use `frontend/eslint.config.js` as the source of truth for frontend linting.

## Testing Guidelines
No automated test suite is currently configured, and no test files are present. For any non-trivial change:
- run `npm run lint` in `frontend/`
- verify key frontend flows manually
- smoke-test backend endpoints and WebSocket behavior locally

When adding tests later, keep frontend tests next to source files or under `frontend/src/__tests__/` and use `*.test.jsx` / `test_*.py` naming.

## Commit & Pull Request Guidelines
Git history is not available in this workspace snapshot, so no local commit convention could be verified. Use short, imperative commit messages, preferably Conventional Commits such as `feat: add lobby filter` or `fix: handle websocket disconnect`.

PRs should include:
- a brief summary of user-visible changes
- linked issue or task ID when available
- screenshots or recordings for UI updates
- manual verification steps for frontend and backend changes

## Security & Configuration Tips
Do not commit secrets or local `.env` files. The backend currently allows `allow_origins=['*']`; tighten CORS before production deployment.