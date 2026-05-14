# Design Document: Student Management System

## Overview

The Student Management System is a full-stack web application that provides CRUD operations for managing student records and their academic marks. The system follows a three-tier architecture:

1. **Database Layer** — PostgreSQL with normalized tables for students and marks
2. **API Layer** — Node.js/Express RESTful API with input validation and pagination
3. **Presentation Layer** — React.js SPA with Bootstrap styling and SweetAlert notifications

The system enables users to create, read, update, and delete student records and their associated marks through a browser-based interface that communicates with the backend API.

## Architecture

```mermaid
graph TB
    subgraph Frontend["React.js Frontend"]
        UI[Bootstrap UI Components]
        State[React State Management]
        API_Client[Axios HTTP Client]
    end

    subgraph Backend["Node.js API Server"]
        Router[Express Router]
        Validation[Input Validation Middleware]
        Controllers[Route Controllers]
        DB_Pool[pg Connection Pool]
    end

    subgraph Database["PostgreSQL"]
        Students[students table]
        Marks[marks table]
    end

    UI --> State
    State --> API_Client
    API_Client -->|HTTP REST| Router
    Router --> Validation
    Validation --> Controllers
    Controllers --> DB_Pool
    DB_Pool --> Students
    DB_Pool --> Marks
    Marks -->|FK: student_id| Students
```

### Key Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| API Framework | Express.js | Lightweight, widely adopted, excellent middleware ecosystem |
| Database Driver | node-postgres (pg) | Native PostgreSQL driver with connection pooling, parameterized queries |
| Frontend HTTP Client | Axios | Promise-based, interceptors for error handling, request/response transforms |
| CSS Framework | Bootstrap 5 | Rapid UI development, responsive grid, form components |
| Notifications | SweetAlert2 | Attractive modal dialogs, promise-based API, customizable |
| State Management | React useState/useEffect | Sufficient for this scope; no need for Redux or Context API |

## Components and Interfaces

### Database Layer

**SQL Schema Script** (`database/schema.sql`)
- Creates `students` and `marks` tables with all constraints
- Idempotent via `CREATE TABLE IF NOT EXISTS`
- Executed independently to set up the database

### API Layer

**Entry Point** (`server.js`)
- Express app configuration (CORS, JSON body parsing)
- Route mounting
- Server startup on configurable port

**Routes** (`routes/students.js`, `routes/marks.js`)
- Define HTTP method + path mappings to controllers
- Apply validation middleware per route

**Validation Middleware** (`middleware/validation.js`)
- `validateStudentBody` — validates create/update student payloads
- `validateMarksBody` — validates create/update marks payloads
- `validateIdParam` — validates :id path parameter is a positive integer
- `validatePaginationParams` — validates page/limit query parameters
- Returns all validation errors at once (not fail-fast)
- Sanitizes SQL metacharacters in string inputs

**Controllers** (`controllers/studentController.js`, `controllers/marksController.js`)
- Business logic for each endpoint
- Calls database queries via the db module
- Formats responses with appropriate HTTP status codes

**Database Module** (`db/index.js`)
- Exports a `pg.Pool` instance configured from environment variables
- Provides `query(text, params)` helper using parameterized queries

### Frontend Layer

**App Component** (`src/App.js`)
- Top-level routing and layout

**StudentList Component** (`src/components/StudentList.js`)
- Fetches paginated student data
- Renders Bootstrap table with student records
- Pagination controls (previous/next, page indicator)
- Loading and error states

**StudentForm Component** (`src/components/StudentForm.js`)
- Reusable form for create and edit operations
- Client-side validation with inline error messages
- Controlled inputs with state management

**StudentMarks Component** (`src/components/StudentMarks.js`)
- Displays marks for a selected student
- Add/edit/delete marks inline

**API Service** (`src/services/api.js`)
- Axios instance with base URL configuration
- Functions: `getStudents(page, limit)`, `getStudent(id)`, `createStudent(data)`, `updateStudent(id, data)`, `deleteStudent(id)`, `createMark(studentId, data)`, `updateMark(markId, data)`, `deleteMark(markId)`

### API Endpoints

| Method | Path | Description | Request Body | Response |
|--------|------|-------------|--------------|----------|
| POST | /api/students | Create student | `{first_name, last_name, email, date_of_birth?}` | 201: created record |
| GET | /api/students | List students (paginated) | — | 200: `{data, pagination}` |
| GET | /api/students/:id | Get student with marks | — | 200: student + marks array |
| PUT | /api/students/:id | Update student | `{first_name, last_name, email, date_of_birth}` | 200: updated record |
| DELETE | /api/students/:id | Delete student | — | 200: success message |
| POST | /api/students/:id/marks | Add mark to student | `{subject, marks}` | 201: created mark |
| PUT | /api/marks/:id | Update mark | `{subject, marks}` | 200: updated mark |
| DELETE | /api/marks/:id | Delete mark | — | 200: success message |

### Pagination Response Format

```json
{
  "data": [...],
  "pagination": {
    "total": 50,
    "page": 1,
    "totalPages": 5,
    "limit": 10
  }
}
```

## Data Models

### Students Table

```sql
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    date_of_birth DATE,
    enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE
);
```

### Marks Table

```sql
CREATE TABLE IF NOT EXISTS marks (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject VARCHAR(100) NOT NULL,
    marks INTEGER NOT NULL CHECK (marks >= 0 AND marks <= 100),
    UNIQUE(student_id, subject)
);
```

### Entity Relationship Diagram

```mermaid
erDiagram
    STUDENTS {
        int id PK
        varchar first_name
        varchar last_name
        varchar email UK
        date date_of_birth
        date enrollment_date
    }
    MARKS {
        int id PK
        int student_id FK
        varchar subject
        int marks
    }
    STUDENTS ||--o{ MARKS : "has many"
```

### TypeScript Interfaces (for reference)

```typescript
interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string | null;
  enrollment_date: string;
}

interface Mark {
  id: number;
  student_id: number;
  subject: string;
  marks: number;
}

interface PaginationMeta {
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}

interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

interface ValidationError {
  field: string;
  message: string;
}

interface ErrorResponse {
  error: string;
  details?: ValidationError[];
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Email uniqueness enforcement

*For any* two student records with identical email addresses, the system SHALL reject the second insert/update and return an error, regardless of all other field values.

**Validates: Requirements 1.2, 1.4, 3.2, 6.3**

### Property 2: Student-subject uniqueness enforcement

*For any* student and subject combination that already exists in the marks table, attempting to insert another marks record with the same student_id and subject SHALL be rejected with an error.

**Validates: Requirements 2.4, 2.5**

### Property 3: Cascade deletion integrity

*For any* student with N associated marks records (where N ≥ 0), deleting that student SHALL result in all N marks records being removed from the database, leaving zero marks referencing that student_id.

**Validates: Requirements 2.3, 7.1**

### Property 4: Student creation round-trip

*For any* valid student data (non-empty first_name ≤100 chars, non-empty last_name ≤100 chars, valid unique email ≤255 chars, optional date_of_birth), creating a student via POST and then retrieving it by the returned ID SHALL yield a record with identical field values.

**Validates: Requirements 3.1, 5.1**

### Property 5: Student update round-trip

*For any* existing student and any valid update payload, updating via PUT and then retrieving by ID SHALL yield a record whose fields match the update payload exactly.

**Validates: Requirements 6.1**

### Property 6: Required fields validation

*For any* student create or update request payload where at least one required field (first_name, last_name, or email) is missing or empty, the API SHALL return HTTP 400 with an error response that identifies every missing field.

**Validates: Requirements 3.3, 6.4**

### Property 7: ID parameter validation

*For any* request to an endpoint accepting an :id path parameter where the value is not a positive integer (e.g., negative numbers, zero, floats, non-numeric strings), the API SHALL return HTTP 400 with an error indicating invalid ID format.

**Validates: Requirements 5.3, 6.5, 7.3**

### Property 8: Pagination slice correctness

*For any* dataset of N students and any valid page P and limit L (where 1 ≤ P, 1 ≤ L ≤ 100), the API SHALL return exactly min(L, max(0, N - (P-1)*L)) records corresponding to the correct offset slice of the dataset sorted by creation date descending.

**Validates: Requirements 4.1, 4.2**

### Property 9: Pagination metadata computation

*For any* dataset of N total students and any valid page P and limit L, the pagination metadata SHALL satisfy: total = N, page = P, limit = L, and totalPages = ceil(N / L).

**Validates: Requirements 4.4**

### Property 10: Invalid pagination parameter rejection

*For any* page or limit query parameter value that is non-numeric, less than 1, or (for limit) greater than 100, the API SHALL return HTTP 400 with an error message identifying the invalid parameter.

**Validates: Requirements 4.6**

### Property 11: Email format validation

*For any* string value in an email field, the API SHALL accept it if and only if it contains exactly one "@" character, a non-empty local part of no more than 64 characters, and a domain part containing at least one "." with total length no greater than 254 characters.

**Validates: Requirements 12.1**

### Property 12: Marks value validation

*For any* numeric value submitted as a marks field, the API SHALL accept it if and only if it is an integer in the range [0, 100] inclusive. Non-integers, values below 0, and values above 100 SHALL be rejected with HTTP 400.

**Validates: Requirements 8.6, 12.2**

### Property 13: Comprehensive error reporting

*For any* request payload containing K distinct validation errors (where K ≥ 1), the API error response SHALL list exactly K error entries, one for each invalid field, rather than stopping at the first error.

**Validates: Requirements 12.3**

### Property 14: String length limit enforcement

*For any* string input field value exceeding 1000 characters, the API SHALL reject the request with HTTP 400 identifying the field that exceeded the maximum length. Additionally, first_name and last_name exceeding 100 characters, and email exceeding 255 characters, SHALL be rejected.

**Validates: Requirements 3.5, 12.4**

### Property 15: SQL metacharacter neutralization

*For any* string input containing SQL metacharacters (single quotes, double quotes, semicolons, or comment sequences), the API SHALL store the literal string value in the database without executing unintended SQL commands, and retrieving the record SHALL return the original string unchanged.

**Validates: Requirements 12.5**

### Property 16: Client-side email and date validation

*For any* form input where the email field does not match a valid email format, or the date of birth is a future date, the frontend SHALL prevent form submission and display inline validation errors without making an API request.

**Validates: Requirements 10.6, 10.7**

## Error Handling

### API Error Response Strategy

All API errors follow a consistent JSON structure:

```json
{
  "error": "Human-readable error message",
  "details": [
    { "field": "email", "message": "Email is already in use" }
  ]
}
```

### Error Categories

| HTTP Status | Condition | Example |
|-------------|-----------|---------|
| 400 | Validation failure | Missing fields, invalid format, length exceeded |
| 404 | Resource not found | Student/mark ID doesn't exist |
| 409 | Conflict | Duplicate email, duplicate student/subject mark |
| 500 | Server error | Database connection failure |

### Error Handling by Layer

**Database Layer:**
- Connection pool handles reconnection automatically
- Query errors are caught and mapped to appropriate HTTP status codes
- Unique constraint violations → 409
- FK constraint violations → 404 (referenced student doesn't exist)
- Other DB errors → 500

**Validation Middleware:**
- Collects ALL validation errors before responding (non-fail-fast)
- Returns 400 with complete list of field errors
- Sanitizes SQL metacharacters before passing to controllers

**Controllers:**
- Wrap database calls in try/catch
- Map known error codes (23505 = unique violation, 23503 = FK violation) to user-friendly messages
- Unknown errors return generic 500 message (no internal details leaked)

**Frontend:**
- Axios response interceptor catches non-2xx responses
- Displays SweetAlert error with the `error` field from response body
- Network errors (no response) show a generic connectivity error
- Form validation errors shown inline below each field

### Graceful Degradation

- If the API is unreachable, the frontend shows a connection error and retains any form data the user entered
- Pagination controls are disabled during loading to prevent race conditions
- Delete confirmation button is disabled during the DELETE request to prevent double-submission

## Testing Strategy

### Testing Approach

The system uses a dual testing approach:
- **Property-based tests** for validation logic, pagination computation, and data integrity properties
- **Example-based unit tests** for specific scenarios, UI components, and integration points
- **Integration tests** for end-to-end API flows with a real test database

### Property-Based Testing

**Library:** [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript property-based testing)

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: student-management-system, Property {N}: {title}`

**Properties to implement:**
- Properties 6, 7, 10, 11, 12, 13, 14 — Pure validation logic (no DB required)
- Properties 8, 9 — Pagination computation (pure math, no DB required)
- Properties 1, 2, 3, 4, 5, 15 — Data integrity (require test database or mocked DB layer)
- Property 16 — Frontend validation (requires React testing utilities)

### Unit Tests (Example-Based)

**Framework:** Jest + React Testing Library

**Coverage areas:**
- Controller functions with mocked database
- Individual validation functions with specific edge cases
- React component rendering with mock data
- SweetAlert integration (confirm/cancel flows)
- Loading states, empty states, error states
- Form population for edit mode
- Pagination control rendering

### Integration Tests

**Framework:** Jest + Supertest

**Coverage areas:**
- Full API request/response cycles against a test PostgreSQL database
- Schema script execution on fresh database
- Cascade deletion end-to-end
- Pagination with real data
- Concurrent request handling (duplicate email race conditions)

### Test Database Strategy

- Use a separate PostgreSQL database for integration tests
- Run schema script before each test suite
- Truncate tables between tests for isolation
- Use environment variables to configure test database connection

### Frontend Testing

**Framework:** Jest + React Testing Library

**Coverage areas:**
- Component rendering with various props/states
- User interaction flows (form submission, pagination, delete confirmation)
- API service function calls with mocked Axios
- SweetAlert notification triggers
- Client-side validation logic (property-tested separately)

