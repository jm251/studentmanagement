# Implementation Plan: Student Management System

## Overview

This plan implements a full-stack student management system with a PostgreSQL database, Node.js/Express API, and React.js frontend. Tasks are ordered to build foundational layers first (database, then API, then frontend), with testing integrated alongside implementation. Each task builds incrementally on previous work, ensuring no orphaned code.

## Tasks

- [x] 1. Set up project structure and database schema
  - [x] 1.1 Initialize project structure and install backend dependencies
    - Create root project directory with `backend/` and `frontend/` subdirectories
    - Initialize `backend/package.json` with npm init
    - Install dependencies: express, pg, cors, dotenv
    - Install dev dependencies: jest, supertest, fast-check
    - Create `.env.example` with DATABASE_URL, PORT placeholders
    - Create `backend/db/index.js` with pg Pool configuration and query helper
    - _Requirements: 1.1, 2.1_

  - [x] 1.2 Create database schema SQL script
    - Create `database/schema.sql` with CREATE TABLE IF NOT EXISTS for students table (id SERIAL PRIMARY KEY, first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL, email VARCHAR(255) UNIQUE NOT NULL, date_of_birth DATE, enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE)
    - Add CREATE TABLE IF NOT EXISTS for marks table (id SERIAL PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, subject VARCHAR(100) NOT NULL, marks INTEGER NOT NULL CHECK (marks >= 0 AND marks <= 100), UNIQUE(student_id, subject))
    - Ensure students table is created before marks table
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 13.1, 13.2, 13.3, 13.4, 13.5_

  - [x] 1.3 Create Express server entry point and route mounting
    - Create `backend/server.js` with Express app configuration
    - Configure CORS middleware, JSON body parsing
    - Mount student routes at `/api/students` and marks routes at `/api/marks`
    - Start server on configurable port from environment variable
    - _Requirements: 3.1, 4.1_

- [x] 2. Implement input validation middleware
  - [x] 2.1 Implement student body validation middleware
    - Create `backend/middleware/validation.js`
    - Implement `validateStudentBody` that checks: first_name (required, ≤100 chars), last_name (required, ≤100 chars), email (required, ≤255 chars, valid format with one "@", non-empty local part ≤64 chars, domain with at least one ".")
    - Collect ALL validation errors before responding (non-fail-fast)
    - Reject any string input exceeding 1000 characters
    - Return HTTP 400 with array of field-level error objects
    - _Requirements: 3.3, 3.5, 6.4, 12.1, 12.3, 12.4_

  - [x] 2.2 Implement marks body validation middleware
    - Add `validateMarksBody` to validation middleware
    - Validate subject (required, string, 1-100 characters) and marks (required, integer, 0-100 inclusive)
    - Collect all errors before responding
    - _Requirements: 8.6, 12.2_

  - [x] 2.3 Implement ID parameter and pagination validation middleware
    - Add `validateIdParam` that checks :id is a positive integer, returns 400 if not
    - Add `validatePaginationParams` that validates page (≥1, numeric) and limit (1-100, numeric), returns 400 for invalid values
    - _Requirements: 4.6, 5.3, 6.5, 7.3_

  - [x] 2.4 Implement SQL metacharacter sanitization
    - Add sanitization logic that neutralizes single quotes, double quotes, semicolons, and comment sequences in string inputs
    - Use parameterized queries in the db module to prevent SQL injection
    - Ensure literal values are stored and retrieved unchanged
    - _Requirements: 12.5_

  - [ ]* 2.5 Write property tests for validation middleware
    - **Property 6: Required fields validation** — For any payload missing at least one required field, API returns 400 identifying every missing field
    - **Property 7: ID parameter validation** — For any non-positive-integer ID, API returns 400 with invalid ID format error
    - **Property 10: Invalid pagination parameter rejection** — For any invalid page/limit value, API returns 400
    - **Property 11: Email format validation** — Email accepted iff it has exactly one "@", non-empty local ≤64 chars, domain with "." and total ≤254 chars
    - **Property 12: Marks value validation** — Marks accepted iff integer in [0, 100]
    - **Property 13: Comprehensive error reporting** — For K validation errors, response lists exactly K error entries
    - **Property 14: String length limit enforcement** — Strings >1000 chars rejected; first_name/last_name >100 and email >255 rejected
    - **Validates: Requirements 3.3, 3.5, 4.6, 5.3, 6.4, 6.5, 7.3, 8.6, 12.1, 12.2, 12.3, 12.4**

- [x] 3. Checkpoint - Validation layer complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement student CRUD API endpoints
  - [x] 4.1 Implement create student endpoint (POST /api/students)
    - Create `backend/routes/students.js` with Express Router
    - Create `backend/controllers/studentController.js`
    - Implement POST handler: insert student into database, return created record with id and enrollment_date, HTTP 201
    - Handle unique constraint violation (error code 23505) → return 409 with email conflict message
    - Handle database unreachable → return 500
    - Apply validateStudentBody middleware
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 4.2 Implement get all students endpoint with pagination (GET /api/students)
    - Implement GET handler with page/limit query params (defaults: page=1, limit=10)
    - Query database with OFFSET/LIMIT, sorted by enrollment_date DESC
    - Return paginated response with data array and pagination metadata (total, page, totalPages, limit)
    - Return empty data array with correct metadata when page exceeds total pages
    - Apply validatePaginationParams middleware
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 4.3 Implement get single student endpoint (GET /api/students/:id)
    - Implement GET handler that fetches student by ID
    - Join with marks table to include associated marks as an array (empty array if no marks)
    - Return 404 if student not found
    - Apply validateIdParam middleware
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 4.4 Implement update student endpoint (PUT /api/students/:id)
    - Implement PUT handler that updates student fields
    - Return updated record with HTTP 200
    - Return 404 if student not found
    - Handle unique constraint violation on email → return 409
    - Apply validateIdParam and validateStudentBody middleware
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 4.5 Implement delete student endpoint (DELETE /api/students/:id)
    - Implement DELETE handler that removes student (cascade deletes marks via DB constraint)
    - Return 200 with success message
    - Return 404 if student not found
    - Apply validateIdParam middleware
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 4.6 Write property tests for student CRUD data integrity
    - **Property 1: Email uniqueness enforcement** — Inserting/updating with duplicate email returns error
    - **Property 4: Student creation round-trip** — Create then retrieve yields identical field values
    - **Property 5: Student update round-trip** — Update then retrieve yields matching fields
    - **Property 8: Pagination slice correctness** — Returns exactly min(L, max(0, N-(P-1)*L)) records at correct offset
    - **Property 9: Pagination metadata computation** — total=N, page=P, limit=L, totalPages=ceil(N/L)
    - **Validates: Requirements 1.2, 1.4, 3.1, 3.2, 4.1, 4.2, 4.4, 5.1, 6.1, 6.3**

  - [ ]* 4.7 Write unit tests for student controller
    - Test create student success and error cases with mocked DB
    - Test pagination with various page/limit combinations
    - Test get single student with marks join
    - Test update with conflict scenarios
    - Test delete with not-found scenario
    - _Requirements: 3.1, 3.2, 4.1, 5.1, 6.1, 7.1_

- [x] 5. Implement marks CRUD API endpoints
  - [x] 5.1 Implement marks routes and controller
    - Create `backend/routes/marks.js` with Express Router
    - Create `backend/controllers/marksController.js`
    - Implement POST /api/students/:id/marks: create mark for student, return 201
    - Handle non-existent student_id → return 404
    - Handle duplicate student_id + subject → return 409
    - Apply validateIdParam and validateMarksBody middleware
    - _Requirements: 8.1, 8.4, 8.6_

  - [x] 5.2 Implement update and delete marks endpoints
    - Implement PUT /api/marks/:id: update mark record, return 200
    - Implement DELETE /api/marks/:id: delete mark record, return 200 with success message
    - Return 404 if mark not found for PUT or DELETE
    - Apply validateIdParam and validateMarksBody middleware for PUT
    - Apply validateIdParam middleware for DELETE
    - _Requirements: 8.2, 8.3, 8.5_

  - [ ]* 5.3 Write property tests for marks data integrity
    - **Property 2: Student-subject uniqueness enforcement** — Duplicate student_id + subject insert is rejected
    - **Property 3: Cascade deletion integrity** — Deleting student removes all N associated marks
    - **Property 15: SQL metacharacter neutralization** — Strings with SQL metacharacters stored and retrieved unchanged
    - **Validates: Requirements 2.3, 2.4, 2.5, 7.1, 12.5**

  - [ ]* 5.4 Write unit tests for marks controller
    - Test create mark success and validation failures
    - Test update mark with not-found scenario
    - Test delete mark success and not-found
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 6. Checkpoint - API layer complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Set up React frontend project
  - [x] 7.1 Initialize React application and install frontend dependencies
    - Create React app in `frontend/` directory using Create React App or Vite
    - Install dependencies: axios, sweetalert2, bootstrap, react-router-dom
    - Configure Bootstrap CSS import in entry point
    - Create `frontend/src/services/api.js` with Axios instance (base URL from environment variable)
    - Implement API service functions: getStudents, getStudent, createStudent, updateStudent, deleteStudent, createMark, updateMark, deleteMark
    - _Requirements: 9.1, 10.1_

- [x] 8. Implement frontend student list and pagination
  - [x] 8.1 Implement StudentList component with pagination
    - Create `frontend/src/components/StudentList.js`
    - Fetch paginated student data from API on mount and page change
    - Render Bootstrap-styled table with first name, last name, email, enrollment date columns
    - Display loading indicator while data is being fetched
    - Display error message if API returns an error
    - Display "no records" message if data array is empty
    - _Requirements: 9.1, 9.4, 9.5, 9.6_

  - [x] 8.2 Implement pagination controls
    - Add previous/next page navigation buttons
    - Display current page number and total pages
    - Disable controls during loading
    - Request corresponding page from API on navigation
    - _Requirements: 9.2, 9.3_

- [x] 9. Implement frontend student form (create and edit)
  - [x] 9.1 Implement StudentForm component for create and edit
    - Create `frontend/src/components/StudentForm.js`
    - Build Bootstrap-styled form with fields: first name (max 50 chars), last name (max 50 chars), email (max 100 chars), date of birth
    - Implement controlled inputs with React state
    - Support create mode (empty form) and edit mode (pre-populated with existing data)
    - _Requirements: 10.1, 10.3_

  - [x] 9.2 Implement client-side form validation
    - Validate all fields non-empty, email format valid, date of birth not in future
    - Display inline validation messages below each invalid field
    - Prevent form submission if any field is invalid (do not send API request)
    - _Requirements: 10.6, 10.7_

  - [x] 9.3 Implement form submission with SweetAlert notifications
    - On create: send POST to API, show SweetAlert success on 201, show SweetAlert error on failure
    - On edit: send PUT to API, show SweetAlert success on 200, show SweetAlert error on failure
    - _Requirements: 10.2, 10.4, 10.5_

  - [ ]* 9.4 Write property test for client-side validation
    - **Property 16: Client-side email and date validation** — Invalid email format or future date of birth prevents submission and shows inline errors
    - **Validates: Requirements 10.6, 10.7**

- [x] 10. Implement frontend delete confirmation and marks management
  - [x] 10.1 Implement delete confirmation with SweetAlert
    - Show SweetAlert confirmation dialog identifying student by name on delete button click
    - On confirm: send DELETE request, show success notification, remove student from list without page reload
    - On cancel: dismiss dialog, take no action
    - Show SweetAlert error if API returns error
    - Disable confirm button while DELETE request is in progress
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 10.2 Implement StudentMarks component
    - Create `frontend/src/components/StudentMarks.js`
    - Display marks for a selected student in a table
    - Provide inline add/edit/delete functionality for marks
    - Show SweetAlert notifications for success and error states
    - _Requirements: 8.1, 8.2, 8.3_

- [x] 11. Wire components together and implement routing
  - [x] 11.1 Implement App component with routing and layout
    - Create `frontend/src/App.js` with React Router
    - Set up routes: student list (home), student detail/marks view, create student, edit student
    - Add Bootstrap navigation layout
    - Wire all components together ensuring data flows correctly between views
    - _Requirements: 9.1, 9.2, 9.3, 10.1, 10.3, 11.1_

  - [ ]* 11.2 Write integration tests for API endpoints
    - Test full CRUD lifecycle for students (create → read → update → delete)
    - Test marks CRUD with cascade deletion
    - Test pagination with multiple records
    - Test validation error responses
    - Use Supertest with test database
    - _Requirements: 3.1, 4.1, 5.1, 6.1, 7.1, 8.1_

  - [ ]* 11.3 Write frontend component tests
    - Test StudentList rendering with mock data and loading/error states
    - Test StudentForm validation and submission flows
    - Test delete confirmation dialog confirm/cancel paths
    - Test pagination control interactions
    - Use React Testing Library with mocked Axios
    - _Requirements: 9.1, 9.4, 9.5, 10.2, 10.7, 11.1, 11.2_

- [x] 12. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The backend uses parameterized queries (pg library) as the primary SQL injection defense; metacharacter sanitization is an additional layer
- fast-check is used for property-based testing on both backend validation and frontend validation logic
- Integration tests require a running PostgreSQL test database configured via environment variables

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4"] },
    { "id": 3, "tasks": ["2.5", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 5, "tasks": ["4.4", "4.5", "5.2"] },
    { "id": 6, "tasks": ["4.6", "4.7", "5.3", "5.4"] },
    { "id": 7, "tasks": ["7.1"] },
    { "id": 8, "tasks": ["8.1"] },
    { "id": 9, "tasks": ["8.2", "9.1"] },
    { "id": 10, "tasks": ["9.2", "9.3"] },
    { "id": 11, "tasks": ["9.4", "10.1", "10.2"] },
    { "id": 12, "tasks": ["11.1"] },
    { "id": 13, "tasks": ["11.2", "11.3"] }
  ]
}
```
