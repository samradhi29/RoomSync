# RoomSync — Room Finding, Roommate Matching & Shared Living Platform

RoomSync is a full-stack **MERN + TypeScript** platform that brings room discovery, compatibility-based roommate matching, shared household shopping lists, Splitwise-style expense splitting, and smart reminders into one sleek dark-themed application.

## Features

- **Find a Room & List a Room** — Search rooms by city, locality, budget, furnishing, room type, and listing type (owner or shared flat), with interactive dark-mode map pins (OpenStreetMap).
- **Property Details & Booking** — Image gallery, amenities, rent/deposit breakdown, map embed, and dual CTAs: **Book Property** or **Find Roommate**.
- **Detailed Roommate Profiles** — Linked to specific properties with age, gender, profession, education, college/company, optional caste/religion, languages, food habits, lifestyle, smoking/drinking, sleep schedule, cleanliness, budget, and preferred roommate type.
- **Discovery, Compatibility & Comparison** — Match score badge, habit filters, side-by-side preference comparison modal, and roommate requests.
- **Automatic Household Groups** — Accepting a roommate request automatically creates/joins a shared household workspace.
- **Shared Shopping List** — Add items one at a time, mark items bought with purchaser attribution (avoiding duplicate purchases), and immediately choose **Split Now** or **Split Later**.
- **Expense-Splitting Dashboard (Splitwise UI)** — Split Now (equal/custom with live sum validation), Split Later queue, per-member balances (paid, owes, to receive, net), and transparent **Mark as Received** settlement ledger. *(Currently uses frontend `localStorage` adapter — backend intentionally left for Code0 implementation; see [SPLITWISE_API_CONTRACT.md](SPLITWISE_API_CONTRACT.md).)*
- **Smart Reminder System** — Header notification bell + household reminder manager for shopping items, unpaid expenses, chores, and payment deadlines.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router v7, Axios, Lucide Icons
- **Backend:** Node.js, Express 5, TypeScript, MongoDB, Mongoose 9, Zod v4, JWT, bcryptjs, Helmet, CORS

## Architecture

```text
RoomSync/
├── backend/
│   └── src/
│       ├── config/database.ts          # MongoDB connection
│       ├── middlewares/                # JWT protect, Zod validate, global errorHandler
│       ├── models/                     # User, Room, Booking, RoommateProfile, Request, Household, ShoppingItem, Reminder
│       ├── validators/                 # Zod request schemas
│       ├── services/                   # Business logic layer
│       ├── controllers/                # HTTP layer
│       ├── routes/                     # REST endpoints (/api/v1/*)
│       └── utils/                      # Helpers & seed.ts
├── frontend/
│   └── src/
│       ├── components/ui/              # Motion primitives, glass modal, dark map embed, badges
│       ├── context/                    # AuthContext, ToastContext
│       ├── layouts/MainLayout.tsx      # Sticky glass navbar + Reminder notification bell
│       ├── services/
│       │   ├── api.ts                  # Axios client with JWT interceptor
│       │   └── expenseLocalService.ts  # Frontend-only Splitwise adapter (swap with Code0 API)
│       └── pages/                      # 13 full dark-theme animated pages
└── SPLITWISE_API_CONTRACT.md           # Exact API contract for building Splitwise backend with Code0
```

## Setup & Installation

1. **Install dependencies:**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Configure backend environment:**
   Copy `backend/.env.example` to `backend/.env` and fill in your MongoDB URI and JWT secret:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/roomsync
   JWT_SECRET=your-strong-secret-key
   CLIENT_URL=http://localhost:5173
   ```

3. **(Optional) Seed demo data:**
   ```bash
   cd backend
   npm run seed
   ```
   Demo accounts created:
   - `aarav@roomsync.dev` / `RoomSync@123`
   - `meera@roomsync.dev` / `RoomSync@123`

4. **Run the application:**
   ```bash
   # Terminal 1 — Backend (http://localhost:5000)
   cd backend && npm run dev

   # Terminal 2 — Frontend (http://localhost:5173)
   cd frontend && npm run dev
   ```

## AI Development Experience (Code0)

Document 3–5 specific development activities completed with the **Code0 VS Code Extension** below before submitting:

1. **Splitwise Expense Model & Validation API** — *(Describe how Code0 assisted, what you verified, and final outcome)*
2. **Equal / Custom Split Calculation & Balance Aggregation** — *(Describe how Code0 assisted, what you verified, and final outcome)*
3. **Settlements "Mark as Received" Endpoint & Authorization Check** — *(Describe how Code0 assisted, what you verified, and final outcome)*
4. **Replacing `expenseLocalService.ts` with Live API Calls & Testing** — *(Describe how Code0 assisted, what you verified, and final outcome)*

## Known Limitations

- The Splitwise expense-splitting and settlement module currently persists in browser `localStorage` via `frontend/src/services/expenseLocalService.ts` until the backend routes from `SPLITWISE_API_CONTRACT.md` are implemented with Code0.
- Property photos use external URLs rather than binary cloud uploads (e.g., S3/Cloudinary).
- Reminders poll on route changes rather than pushing over WebSockets.
