# EquiSplit

EquiSplit is a full-stack multi-user bill splitter built with React and Supabase. It supports authentication, shared groups, equal or custom expense splits, debt simplification, settlements, and realtime sync.

## Tech stack

- React 19 with functional components and hooks
- Supabase Auth, Postgres, and Realtime
- Supabase JS client only, no axios
- Modern responsive CSS with a custom glassmorphism UI

## Folder structure

```text
.
├── .env.example
├── public
├── src
│   ├── components
│   │   ├── ui
│   │   │   └── Modal.jsx
│   │   ├── AddExpenseModal.jsx
│   │   ├── AuthPage.jsx
│   │   ├── CreateGroupModal.jsx
│   │   ├── Dashboard.jsx
│   │   ├── ExpenseList.jsx
│   │   ├── GroupDetails.jsx
│   │   ├── GroupList.jsx
│   │   ├── InviteMemberForm.jsx
│   │   └── SettlementView.jsx
│   ├── context
│   │   └── AuthContext.jsx
│   ├── hooks
│   │   └── useBillSplitterData.js
│   ├── lib
│   │   └── supabase.js
│   ├── utils
│   │   ├── billMath.js
│   │   └── format.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
└── supabase
    └── schema.sql
```

## Setup

1. Create a Supabase project.
2. Open the Supabase SQL editor and run the schema from `supabase/schema.sql`.
3. In Supabase Auth, enable Email auth and configure email confirmation as desired.
4. Copy `.env.example` to `.env` and fill in your project URL and anon key.
5. Install dependencies with `npm install`.
6. Start the app with `npm run dev`.

## Environment variables

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Database notes

- `auth.users` remains the source of truth for authentication.
- `profiles` mirrors auth users so invites by email can work from the client.
- Realtime is enabled for `groups`, `group_members`, `expenses`, `expense_splits`, and `settlements`.
- RLS policies restrict reads and writes to authenticated group members.

## Core logic

Debt simplification lives in `src/utils/billMath.js`.

It:

1. Totals how much each member paid.
2. Totals how much each member owes from expense splits.
3. Applies completed settlements back into the running balances.
4. Computes each member's net balance.
5. Matches debtors and creditors greedily to minimize the number of transactions.

## Available flows

- Sign up, login, logout, and session persistence
- Create groups and invite members by email or user ID
- Add equal or unequal expenses
- View per-group and overall balances
- Create pending settlements and mark them completed
- Realtime refresh when expenses or settlements change

## Commands

```bash
npm run dev
npm run build
npm run lint
```
