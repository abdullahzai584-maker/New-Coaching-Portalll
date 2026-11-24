# OURGYM Management Portal

A premium, mobile-first gym management SaaS foundation built with Next.js App Router, TypeScript, Tailwind CSS, MongoDB and Auth.js-ready architecture.

## Current preview

- Responsive premium owner dashboard at `/dashboard`
- Responsive login experience at `/login`
- Dark charcoal, neon-lime and orange fitness theme
- Mobile sidebar navigation and reduced-motion support
- Multi-tenant `Gym`, `User` and privacy-safe `TrialSession` models
- Argon2id password hashing utility
- Consistent API response helpers

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/login`.

Required environment variables:

```env
MONGODB_URI=
AUTH_SECRET=
OWNER_EMAIL=abdullah.owner@ourcoaching.pk
OWNER_INITIAL_PASSWORD=
TRIAL_EMAIL=trail@ourcoaching.pk
TRIAL_INITIAL_PASSWORD=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Never commit `.env.local` or real credentials. Initial passwords must be provided through deployment secrets and hashed before storage.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run seed
npm run test
```

## Planned production modules

Authentication and RBAC, secure seed, tenant isolation, members, trainers, memberships, attendance and QR check-in, workout and diet plans, progress tracking, payments and invoices, classes, reports, notifications, trial isolation, licensing controls, file storage and role-aware AI assistant.
