# SSF Puthoor Sector — Organizational Portal (MERN Stack)

A full-stack, role-based attendance and unit management web portal for **SSF Puthoor Sector**, built with **MongoDB, Express.js, React (Vite + Tailwind CSS), and Node.js**.

## Project Structure

```
PUTHURSECTOR/
├── server/                 # Node.js + Express + Mongoose API
│   ├── config/db.js        # MongoDB connection
│   ├── middleware/auth.js  # JWT verifyToken, isSectorAdmin, isUnitAdmin, enforceUnitReadOnly
│   ├── models/             # User, Unit, Candidate, Attendance Mongoose schemas
│   ├── routes/             # auth, units, candidates, attendance REST APIs
│   ├── seed.js             # Database seed script
│   ├── server.js           # Express server entry point
│   └── .env.example
└── client/                 # React + Vite + Tailwind CSS SPA
    ├── src/
    │   ├── api/axios.js
    │   ├── components/     # Layout, ProtectedRoute, StatCard
    │   ├── context/        # AuthContext
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── unit/       # UnitDashboard, UnitParticipants (View-Only)
    │   │   └── sector/     # SectorDashboard, UnitManagement, CandidatesAndAttendance, SectorReports
    │   └── utils/exportUtils.js
    └── .env.example
```

## Demo Credentials (Populated by `seed.js`)

| Role | Username | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Sector Admin** | `sector_admin` | `Password@123` | Full Control (Units, Candidates, Attendance, Reports) |
| **Unit A Admin** | `unit_a` | `Password@123` | Strictly View-Only (Unit A data & CSV/Print export) |
| **Unit B Admin** | `unit_b` | `Password@123` | Strictly View-Only (Unit B data & CSV/Print export) |
| **Unit C Admin** | `unit_c` | `Password@123` | Strictly View-Only (Unit C data & CSV/Print export) |

## Setup & Running Locally

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/ssf_puthoor_sector`) or a MongoDB Atlas URI.

### 2. Backend Setup (`/server`)
```bash
cd server
cp .env.example .env
# Edit .env if using a custom MONGO_URI or JWT_SECRET
npm install
npm run seed
npm run dev
```
The API server starts on `http://localhost:5000`.

### 3. Frontend Setup (`/client`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
The React app starts on `http://localhost:5173`.
