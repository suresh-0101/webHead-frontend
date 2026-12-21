# Community Learning Frontend

A responsive React + TypeScript frontend for a community-driven learning platform. It lets users register and sign in, discover communities, organize learning modules, share resources, vote and discuss content, manage memberships, and follow notifications.

![Module overview](screenshots/module-overview.png)

## Features

- Email/password login and Google OAuth entry
- JWT authentication with refresh/logout handling
- Public and private community discovery
- Community creation, editing, deletion, membership, and invitations
- Owner/moderator/member role management
- Ordered learning modules with resources directly inside each module
- Resource categories for Video, Blog, Documentation, and PDF
- YouTube thumbnail previews and embedded video playback
- Upvotes/downvotes, threaded comments, and resource sorting
- Resource reports and moderator review actions
- Community activity and unread notifications
- User profile and contribution summary
- Responsive desktop and mobile navigation
- Netlify SPA route fallback

## Screenshots

### Module overview

![Module overview](screenshots/module-overview.png)

### Learning resources

![Learning resource list](screenshots/resource-list.png)

### Responsive community view

![Mobile community view](screenshots/community-mobile.png)

## Tech stack

- React 19
- TypeScript
- Vite
- React Router
- Axios
- Tailwind CSS
- Inter and Manrope variable fonts
- React Context for authentication state

## Project structure

```text
frontend/
├── public/
│   └── _redirects
├── screenshots/
├── src/
│   ├── api/                 # Axios client and interceptors
│   ├── auth/                # Authentication context and hooks
│   ├── community/           # Community and activity API services
│   ├── pages/               # Application screens
│   ├── App.tsx              # Routes
│   └── main.tsx             # React entry point
├── .env.example
└── vite.config.ts
```

## Prerequisites

- Node.js 20 or later
- A running Spring backend
- A deployed backend URL for Netlify builds

## Local development

1. Start the backend on `http://localhost:8080`.

2. Install dependencies:

   ```bash
   cd frontend
   npm install
   ```

3. Copy the environment example:

   ```bash
   cp .env.example .env
   ```

4. Keep the local values:

   ```text
   VITE_BACKEND_ORIGIN=http://localhost:8080
   VITE_API_BASE_URL=/api
   ```

5. Start Vite:

   ```bash
   npm run dev
   ```

Open `http://localhost:5173`.

Vite proxies `/api` requests to `VITE_BACKEND_ORIGIN` during local development.

## Production environment variables

Set these in Netlify or another static host:

```text
VITE_BACKEND_ORIGIN=https://api.example.com
VITE_API_BASE_URL=https://api.example.com/api
```

Both values must use HTTPS. They are public build variables, not secrets. Do not place database passwords, Google OAuth client secrets, or JWT signing secrets in `VITE_*` variables.

## Netlify deployment

Use one of these layouts:

- Repository root contains `frontend/`: set Base directory to `frontend`, Publish directory to `dist`, and Build command to `npm run build`.
- Frontend files were moved to the repository root: set Base directory to blank/root, Publish directory to `dist`, and Build command to `npm run build`.

The exact environment-variable names are:

```text
VITE_BACKEND_ORIGIN
VITE_API_BASE_URL
```

Do not set a variable named `giVITE_BACKEND_ORIGIN`. Keep `public/_redirects` in the build output so React Router routes work after refresh.

If the production backend returns CORS errors, set the backend `FRONTEND_URL` environment variable to the exact Netlify origin:

```text
FRONTEND_URL=https://your-site.netlify.app
```

Do not append a path or trailing slash.

## Render backend deployment

The backend deploy artifacts are the repository `Dockerfile` and `render.yaml`. Use `RENDER_DEPLOYMENT.md` for database URLs, required environment variables, Google callback URLs, health checks, and persistent PDF-storage notes.

## Google OAuth deployment

Google requires the public backend callback URL:

```text
https://api.example.com/login/oauth2/code/google
```

Configure this as an Authorized redirect URI in Google Cloud Console. Set the backend's `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `FRONTEND_URL` values as backend environment variables.

## Available scripts

```bash
npm run dev       # Start local Vite server
npm run build     # Type-check and create production build
npm run lint      # Run frontend lint checks
npm run preview   # Preview the production build locally
```

## Authentication storage

The frontend stores the access token, refresh token, and user session in tab-scoped `sessionStorage`. Protected routes redirect unauthenticated users to `/login`.

## API communication

The Axios client attaches the JWT access token to protected requests. It also refreshes the session when a protected request receives an unauthorized response.

See the backend Swagger UI or the Postman collection in `../api/` for the complete endpoint contract.
