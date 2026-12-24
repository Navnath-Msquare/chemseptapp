# ChemSepT – Company Management Application (Backend API)

Enterprise-grade, secure, multi-tenant capable REST API backend for **ChemSepT Company Management System**, powering the Web Admin Dashboard, React Native Android, and iOS applications.

---

## 🛠 Technology Stack

- **Runtime**: Node.js (ES6+ Modules)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) with Refresh Strategy
- **Security**: Helmet, CORS, Express Rate Limit, bcryptjs
- **Validation**: Joi
- **File Upload**: Multer (restricted mime types, 25MB max)
- **Logging & Audits**: Morgan + MongoDB-backed Immutable Audit Logs

---

## 📁 Project Architecture

```
backend/
├── src/
│   ├── config/             # DB connection & environment variables
│   ├── constants/          # Roles, Privileges, and Module definitions
│   ├── controllers/        # Request handlers (Auth, HR, Mfg, Company, etc.)
│   ├── middlewares/        # Auth (JWT), RBAC, Ownership (IDOR), Upload, Error
│   ├── models/             # Mongoose schemas with indexes & companyId isolation
│   ├── routes/             # Centralized API v1 endpoints
│   ├── services/           # Reusable business logic & Audit logging
│   ├── utils/              # Standard ApiResponse helper & Seed script
│   ├── app.js              # Express app setup with security middlewares
│   └── server.js           # Server bootstrap
├── .env.example
├── .env
└── package.json
```

---

## 🔐 Credentials & Seeding

Initial Super Admin credentials:
- **Email**: `admin@chemsept.in`
- **Password**: `Chemsept@2020`

To populate the database with default master data, roles, and admin account:

```bash
npm run seed
```

---

## 🚀 Running the Backend

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Environment (`.env`)
Make sure your MongoDB instance is running:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chemsept_db
JWT_ACCESS_SECRET=your_jwt_secret
```

### 3. Start Development Server
```bash
npm run dev
# or for standard production node start
npm start
```

Server will run at `http://localhost:5000/api/v1`.

