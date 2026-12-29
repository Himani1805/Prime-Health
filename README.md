# 🏥 Prime Health: Multi-Tenant Hospital Management System

[![Node.js](https://img.shields.io/badge/node-%3E%3D20.19-brightgreen)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-%2347A248.svg?style=flat&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

🌐 **[Live Demo](https://prime-health-one.vercel.app/)**

Prime Health is a hospital management platform built on the MERN stack. Multiple hospitals share one application, and each hospital's clinical data is stored in its own MongoDB database.

## 🔑 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Hospital Admin | `admin@example.com` | `Admin@123` |
| Doctor | `doctor@example.com` | `Doctor@123` |
| Receptionist | `reception@example.com` | `Reception@123` |

The demo hospital and its sample records are created automatically the first time the backend starts. Set `SEED_DEMO=false` to disable this.

## ✨ Features

| Feature | Description |
|---------|-------------|
| Multi-tenancy | One dedicated MongoDB database per hospital, selected from the signed-in user's tenant |
| Hospital registration | New hospitals sign up and get their own admin account |
| Role-based access | Admin, Doctor, Nurse, Receptionist and Pharmacist each see what their role allows |
| Staff management | Admins add and edit staff and receive a temporary password for new members |
| Patient management | Register patients, assign a doctor and search by name, ID or phone |
| Appointments | Book time slots with double-booking protection and mark visits complete or cancelled |
| Prescriptions | Write prescriptions, reuse saved templates and download a PDF |
| Dashboard | Hospital statistics, a six-month trend chart and recent activity |

## 🌐 Live Deployment

- **Frontend (Vercel):** https://prime-health-one.vercel.app/
- **Backend (Render):** https://prime-health.onrender.com/

## 💻 Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Frontend | React, Vite, React Router |
| State | Redux Toolkit |
| Styling | Tailwind CSS, Recharts |
| Security | JWT, bcryptjs, Helmet |
| Integrations | PDFKit, Nodemailer, Cloudinary |

## 🚀 Quick Start

### Prerequisites
- Node.js 20.19 or newer
- MongoDB (local or Atlas)

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Update `MONGO_URI` and `JWT_SECRET` in `.env`. SMTP and Cloudinary settings are optional.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## 📁 Project Structure

```
Prime-Health/
├── backend/
│   ├── server.js
│   └── src/
│       ├── config/        # Database, tenant and upload configuration
│       ├── controllers/
│       ├── middlewares/   # Authentication, roles and error handling
│       ├── models/
│       ├── routes/
│       └── utils/
└── frontend/
    └── src/
        ├── api/
        ├── components/
        ├── pages/
        ├── redux/
        └── utils/
```

## 📊 API Endpoints

### Authentication and Hospitals
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/forgotpassword`
- `PUT /api/auth/resetpassword/:resettoken`
- `POST /api/hospitals/register`
- `GET /api/hospitals/me`

### Staff
- `GET /api/users`
- `POST /api/users`
- `PUT /api/users/:id`
- `PUT /api/users/:id/photo`

### Patients
- `GET /api/patients`
- `POST /api/patients/register`

### Appointments
- `GET /api/appointments`
- `POST /api/appointments/book`
- `PUT /api/appointments/:id/status`

### Prescriptions
- `GET /api/prescriptions`
- `POST /api/prescriptions`
- `GET /api/prescriptions/:id/download`
- `GET /api/prescription-templates`
- `POST /api/prescription-templates`
- `DELETE /api/prescription-templates/:id`

### Dashboard
- `GET /api/dashboard/stats`
- `GET /api/dashboard/chart`

## 🚢 Deployment

- **Frontend (Vercel):** root directory `frontend`, build command `npm run build`, output directory `dist`.
- **Backend (Render):** root directory `backend`, start command `npm start`, with `MONGO_URI`, `JWT_SECRET` and `NODE_ENV=production`.
