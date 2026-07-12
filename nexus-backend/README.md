# Nexus Backend — Week 1 (Setup + Authentication) — Supabase Edition

This backend uses **Supabase (Postgres)** instead of MongoDB. It has:
- Express server
- Supabase client connection
- `users` table (see `setup.sql`) with role (`investor` / `entrepreneur`) and profile fields
- JWT-based register / login / get-profile / update-profile (our own auth, not Supabase Auth —
  Supabase here is used purely as the database)

## 1. Create your Supabase project

1. Go to https://supabase.com → sign up → **New Project**
2. Set a name, database password (save it), region → **Create new project** (takes ~2 min)

## 2. Create the `users` table

In Supabase: **SQL Editor** (left sidebar) → **New Query** → paste the contents of `setup.sql` → **Run**.

## 3. Get your API credentials

**Project Settings** (gear icon) → **API**:
- Copy the **Project URL**
- Copy the **service_role key** (click "Reveal") — this is secret, backend-only, never expose it in frontend code

## 4. Install dependencies

```bash
cd nexus-backend
npm install
```

## 5. Configure environment variables

```bash
cp .env.example .env
```
Fill in:
- `SUPABASE_URL` — your Project URL
- `SUPABASE_SERVICE_KEY` — your service_role key
- `JWT_SECRET` — generate with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- `CLIENT_URL` — your frontend's URL, e.g. `http://localhost:5173`

## 6. Run the server

```bash
npm run dev
```

You should see:
```
🚀 Server running on http://localhost:5000
✅ Supabase connected
```

## 7. Test it (before touching the frontend)

**Register a user:**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"password123","role":"investor"}'
```
Copy the returned `token`.

**Login:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"password123"}'
```

**Get your own profile (protected route):**
```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer PASTE_YOUR_TOKEN_HERE"
```

If that returns your user data, auth is fully working end to end. You can also check
**Table Editor** in Supabase to see the new row appear in `users`.

## 8. Connect the frontend

In the Nexus frontend repo, create a `.env` file with:
```
VITE_API_URL=http://localhost:5000/api
```

The `AuthContext.tsx` already provided for this project calls `/api/auth/login` and
`/api/auth/register` on this backend — no frontend code changes needed for this switch,
since the API's request/response shape is unchanged.

## Project structure

```
nexus-backend/
├── config/
│   └── supabase.js         # Supabase client + connection check
├── controllers/
│   └── authController.js   # register/login/profile logic
├── middleware/
│   └── auth.js             # JWT verification + role checking (unchanged)
├── models/
│   └── User.js             # query helper functions (replaces Mongoose model)
├── routes/
│   └── authRoutes.js       # /api/auth/* endpoint definitions (unchanged)
├── setup.sql               # run this in Supabase's SQL Editor first
├── .env.example
├── server.js
└── package.json
```

## What's next

This backend now covers **Milestone 1, 2, and 3** (Setup, Auth, Meeting Scheduling).
See `meeting-test-cases.md` (provided separately in chat) to test the meetings API.

Next up: Milestone 4 (Video Calling / Socket.IO) and Milestone 5 (Document Chamber) —
same pattern: new table in Supabase, new model, new controller, new routes, wire into `server.js`.
