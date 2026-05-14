# Student Management System

Full-stack application with Node.js/Express API, PostgreSQL database, and React.js frontend.

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm

## Setup

### 1. Database

Create a PostgreSQL database and run the schema script:

```bash
psql -U your_user -d your_database -f database/schema.sql
```

### 2. Backend

```bash
cd backend
npm install
```

Create a `.env` file (use `.env.example` as reference):

```
DATABASE_URL=postgresql://username:password@localhost:5432/student_management
PORT=3000
```

Start the server:

```bash
npm start
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and connects to the API at `http://localhost:3000/api`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/students | Create student |
| GET | /api/students?page=1&limit=10 | List students (paginated) |
| GET | /api/students/:id | Get student with marks |
| PUT | /api/students/:id | Update student |
| DELETE | /api/students/:id | Delete student |
| POST | /api/students/:id/marks | Add mark |
| PUT | /api/marks/:id | Update mark |
| DELETE | /api/marks/:id | Delete mark |

## Testing

```bash
cd backend
npm test
```

## Postman Collection

Import `postman/Student_Management_API.postman_collection.json` into Postman to test all endpoints.
https://student-management-api.docs.buildwithfern.com/student-management-api/introduction