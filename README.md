# Telugu Dharsini

Canonical mobile app root: `Telugu-Dharsini-1/`

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Start Expo app

```bash
npm run start
```

3. Start backend API (optional, separate terminal)

```bash
npm run server:dev
```

## Quality Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run test:unit
```

## Script Notes

- `npm run expo:dev` is a local cross-platform Expo dev command.
- `npm run expo:dev:replit` is reserved for Replit-style environments.

## Repository Layout Guidance

- Treat this directory as the source of truth for app and server changes.
- Legacy nested copies were archived under `archive/legacy-snapshots/` and should not be used for active development.

## API Endpoints

- `GET /api/health` - service health check
- `POST /api/auth/register` - register a user with username/password (password is hashed)
- `POST /api/auth/login` - verify username/password against hashed credentials

## Auth Migration Path

- Migration notes: `docs/auth-migration-path.md`
- SQL transition script: `migrations/0001_password_hash_transition.sql`
