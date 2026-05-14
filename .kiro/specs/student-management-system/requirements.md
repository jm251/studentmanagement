# Requirements Document

## Introduction

A full-stack student management system that provides CRUD operations for student data with normalized PostgreSQL database tables, paginated API endpoints built with Node.js, and a React.js frontend with Bootstrap styling and SweetAlert notifications.

## Glossary

- **System**: The full-stack student management application comprising the API server, database, and frontend client
- **API_Server**: The Node.js backend server that exposes RESTful endpoints for student data operations
- **Database**: The PostgreSQL relational database storing student and marks data in normalized tables
- **Frontend**: The React.js client application that provides the user interface for interacting with the API
- **Student_Record**: A database entry containing a student's personal information (name, email, date of birth, enrollment date)
- **Marks_Record**: A database entry containing a student's academic marks for a specific subject
- **Pagination**: The mechanism of dividing large result sets into discrete pages controlled by page number and limit parameters
- **Pagination_Metadata**: Response data including total record count, current page, total pages, and records per page

## Requirements

### Requirement 1: Database Schema for Students Table

**User Story:** As a developer, I want a normalized students table in PostgreSQL, so that student personal information is stored consistently and can be referenced by related tables.

#### Acceptance Criteria

1. THE Database SHALL store student records with the following fields: a unique auto-incrementing integer primary key (id), first name (VARCHAR(100), NOT NULL), last name (VARCHAR(100), NOT NULL), email (VARCHAR(255), UNIQUE, NOT NULL), date of birth (DATE, nullable), and enrollment date (DATE, NOT NULL, defaults to current date)
2. THE Database SHALL enforce a unique constraint on the student email field
3. THE Database SHALL automatically generate a primary key for each new student record
4. IF a student record is inserted with an email that already exists, THEN THE Database SHALL reject the insert and return an error indicating a unique constraint violation
5. IF a student record is inserted with a missing first name, last name, or email value, THEN THE Database SHALL reject the insert and return an error indicating a NOT NULL constraint violation

### Requirement 2: Database Schema for Marks Table

**User Story:** As a developer, I want a normalized marks table linked to students via foreign key, so that academic records are properly associated with individual students.

#### Acceptance Criteria

1. THE Database SHALL store marks records with the following fields: a unique auto-incrementing integer primary key (id), a foreign key referencing the students table (student_id, NOT NULL), subject name (VARCHAR with a maximum length of 100 characters, NOT NULL), and marks obtained (INTEGER, NOT NULL, constrained to values between 0 and 100 inclusive)
2. THE Database SHALL enforce a foreign key constraint on student_id referencing the students table primary key
3. WHEN a student record is deleted, THE Database SHALL cascade the deletion to all associated marks records
4. THE Database SHALL enforce a unique constraint on the combination of student_id and subject, ensuring only one marks record exists per student per subject
5. IF an INSERT or UPDATE violates the unique constraint on student_id and subject, THEN THE Database SHALL reject the operation and return an error indicating a duplicate record exists for that student and subject

### Requirement 3: Create Student API Endpoint

**User Story:** As a user, I want to create new student records via the API, so that I can add students to the system.

#### Acceptance Criteria

1. WHEN a POST request is sent to /api/students with valid student data (first name, last name, email, and optionally date of birth), THE API_Server SHALL create a new student record in the Database and return the created record including the generated id, all provided fields, and the default enrollment date, with HTTP status 201
2. WHEN a POST request is sent to /api/students with an email that already exists in the Database, THE API_Server SHALL return an error response with HTTP status 409 and an error message indicating the email is already in use
3. WHEN a POST request is sent to /api/students with missing required fields (first name, last name, or email), THE API_Server SHALL return an error response with HTTP status 400 and an error message identifying which required fields are missing
4. IF the Database is unreachable when processing a create student request, THEN THE API_Server SHALL return an error response with HTTP status 500 and an error message indicating a server-side failure
5. WHEN a POST request is sent to /api/students with a first name or last name exceeding 100 characters, or an email exceeding 255 characters, THE API_Server SHALL return an error response with HTTP status 400 and an error message identifying the field that exceeds the allowed length

### Requirement 4: Retrieve All Students API Endpoint with Pagination

**User Story:** As a user, I want to retrieve a paginated list of all students, so that I can browse student records efficiently without loading all data at once.

#### Acceptance Criteria

1. WHEN a GET request is sent to /api/students, THE API_Server SHALL return a paginated list of student records sorted by creation date in descending order with HTTP status 200
2. WHEN a GET request includes query parameters "page" and "limit", THE API_Server SHALL return the corresponding page of results with the specified number of records per page, where "page" accepts values from 1 to the total number of pages and "limit" accepts values from 1 to 100
3. IF the "page" or "limit" query parameters are absent from the request, THEN THE API_Server SHALL default to page 1 with a limit of 10 records
4. THE API_Server SHALL include Pagination_Metadata in the response containing: total record count, current page number, total number of pages, and records per page
5. WHEN the requested page exceeds the total number of pages, THE API_Server SHALL return an empty data array with Pagination_Metadata reflecting the total record count, the requested page number, the total number of pages, and the configured records per page
6. IF the "page" or "limit" query parameters are non-numeric, less than 1, or "limit" exceeds 100, THEN THE API_Server SHALL return an error response with HTTP status 400 and a message indicating the invalid parameter

### Requirement 5: Retrieve Single Student API Endpoint

**User Story:** As a user, I want to retrieve a single student by ID including their marks, so that I can view complete student details.

#### Acceptance Criteria

1. WHEN a GET request is sent to /api/students/:id with a valid student ID (a positive integer matching an existing record), THE API_Server SHALL return the student record including all Student_Record fields and an array of all associated Marks_Records (empty array if the student has no marks) with HTTP status 200
2. IF a GET request is sent to /api/students/:id with a student ID that does not match any existing student record, THEN THE API_Server SHALL return an error response with HTTP status 404 and an error message indicating the student was not found
3. IF a GET request is sent to /api/students/:id where the ID is not a positive integer, THEN THE API_Server SHALL return an error response with HTTP status 400 and an error message indicating the ID format is invalid
4. IF the Database is unreachable when processing a GET request to /api/students/:id, THEN THE API_Server SHALL return an error response with HTTP status 500 and a descriptive error message

### Requirement 6: Update Student API Endpoint

**User Story:** As a user, I want to update an existing student's information, so that I can correct or modify student data.

#### Acceptance Criteria

1. WHEN a PUT request is sent to /api/students/:id with valid update data containing first name, last name, email, and date of birth, THE API_Server SHALL update the student record in the Database and return the updated record with HTTP status 200
2. WHEN a PUT request is sent to /api/students/:id with a non-existent student ID, THE API_Server SHALL return an error response with HTTP status 404 and a descriptive error message indicating the student was not found
3. WHEN a PUT request is sent to /api/students/:id with an email that already belongs to another student, THE API_Server SHALL return an error response with HTTP status 409 and a descriptive error message indicating the email conflict
4. WHEN a PUT request is sent to /api/students/:id with missing required fields (first name, last name, or email), THE API_Server SHALL return an error response with HTTP status 400 and a descriptive error message identifying the missing fields
5. WHEN a PUT request is sent to /api/students/:id with an invalid ID format, THE API_Server SHALL return an error response with HTTP status 400 and a descriptive error message indicating the ID format is invalid

### Requirement 7: Delete Student API Endpoint

**User Story:** As a user, I want to delete a student record, so that I can remove students who are no longer enrolled.

#### Acceptance Criteria

1. WHEN a DELETE request is sent to /api/students/:id with a valid student ID that exists in the Database, THE API_Server SHALL delete the student record and all marks records associated with that student ID from the Database and return HTTP status 200 with a response body containing a message indicating successful deletion
2. IF a DELETE request is sent to /api/students/:id with a student ID that does not exist in the Database, THEN THE API_Server SHALL return HTTP status 404 with a response body containing an error message indicating that no student was found for the given ID
3. IF a DELETE request is sent to /api/students/:id with an invalid ID format, THEN THE API_Server SHALL return HTTP status 400 with a response body containing an error message indicating the ID format is invalid

### Requirement 8: Student Marks CRUD Operations

**User Story:** As a user, I want to add, update, and delete marks for a student, so that I can manage academic records.

#### Acceptance Criteria

1. WHEN a POST request is sent to /api/students/:id/marks with a valid subject (string, 1 to 100 characters) and marks value (integer, 0 to 100), THE API_Server SHALL create a new marks record associated with the student and return the created record with HTTP status 201
2. WHEN a PUT request is sent to /api/marks/:id with a valid marks ID and valid update data (subject as string 1 to 100 characters, marks as integer 0 to 100), THE API_Server SHALL update the marks record and return the updated record with HTTP status 200
3. WHEN a DELETE request is sent to /api/marks/:id with a valid marks ID, THE API_Server SHALL delete the marks record and return HTTP status 200 with a success message
4. IF a POST request to /api/students/:id/marks references a non-existent student ID, THEN THE API_Server SHALL return an error response with HTTP status 404 and a descriptive error message
5. IF a PUT or DELETE request is sent to /api/marks/:id with a marks ID that does not exist, THEN THE API_Server SHALL return an error response with HTTP status 404 and a descriptive error message
6. IF a POST or PUT request is sent with missing required fields or marks value outside the range 0 to 100, THEN THE API_Server SHALL return an error response with HTTP status 400 and a message indicating the validation failure

### Requirement 9: React Frontend Student List View

**User Story:** As a user, I want to view a paginated list of students in the browser, so that I can browse and manage student records visually.

#### Acceptance Criteria

1. THE Frontend SHALL display a Bootstrap-styled list view showing student records retrieved from the API_Server, displaying at minimum each student's first name, last name, email, and enrollment date
2. THE Frontend SHALL display pagination controls including page navigation buttons and an indication of the current page number and total pages, derived from the Pagination_Metadata returned by the API_Server
3. WHEN the user navigates to a different page, THE Frontend SHALL request the corresponding page from the API_Server and update the displayed list
4. WHILE student data is being loaded from the API_Server, THE Frontend SHALL display a loading indicator
5. IF the API_Server returns an error response when fetching student records, THEN THE Frontend SHALL display an error message indicating that student data could not be loaded
6. IF the API_Server returns an empty data array, THEN THE Frontend SHALL display a message indicating that no student records exist

### Requirement 10: React Frontend Student Form

**User Story:** As a user, I want Bootstrap-styled forms to create and edit student records, so that I can input and modify student data through the browser.

#### Acceptance Criteria

1. THE Frontend SHALL provide a Bootstrap-styled form with required fields for first name (maximum 50 characters), last name (maximum 50 characters), email (maximum 100 characters), and date of birth for creating new student records
2. WHEN the user submits the create form with valid data, THE Frontend SHALL send a POST request to the API_Server and display a SweetAlert success notification upon successful creation
3. WHEN the user selects a student for editing, THE Frontend SHALL populate the form with the existing student data
4. WHEN the user submits the edit form with valid data, THE Frontend SHALL send a PUT request to the API_Server and display a SweetAlert success notification upon successful update
5. IF the API_Server returns an error response, THEN THE Frontend SHALL display a SweetAlert error notification with the error message
6. THE Frontend SHALL validate that all fields are non-empty, that the email field contains a valid email format, and that the date of birth is not a future date before enabling form submission
7. IF the user attempts to submit the form with one or more invalid fields, THEN THE Frontend SHALL display an inline validation message below each invalid field indicating the reason for failure and SHALL NOT send a request to the API_Server

### Requirement 11: React Frontend Delete Confirmation

**User Story:** As a user, I want a confirmation dialog before deleting a student, so that I can avoid accidental deletions.

#### Acceptance Criteria

1. WHEN the user clicks the delete button for a student, THE Frontend SHALL display a SweetAlert confirmation dialog that identifies the student by name and asks the user to confirm the deletion
2. WHEN the user confirms the deletion, THE Frontend SHALL send a DELETE request to the API_Server, display a SweetAlert success notification upon successful response, and remove the deleted student from the displayed list without requiring a full page reload
3. WHEN the user cancels the deletion, THE Frontend SHALL dismiss the dialog and take no further action
4. IF the API_Server returns an error during deletion, THEN THE Frontend SHALL display a SweetAlert error notification containing the error message returned by the API_Server
5. WHILE the DELETE request is in progress, THE Frontend SHALL disable the delete confirmation button to prevent duplicate submissions

### Requirement 12: API Input Validation

**User Story:** As a developer, I want the API to validate all incoming data, so that invalid data does not corrupt the database.

#### Acceptance Criteria

1. WHEN a request contains an email field, THE API_Server SHALL validate that the value contains exactly one "@" character, a non-empty local part of no more than 64 characters, and a domain part containing at least one "." with a total length no greater than 254 characters, before processing the request
2. WHEN a request contains a marks field, THE API_Server SHALL validate that the value is an integer between 0 and 100 inclusive
3. WHEN validation fails, THE API_Server SHALL return HTTP status 400 with a response body that lists each failing field name and a corresponding error description, including all validation errors found in the request rather than stopping at the first error
4. THE API_Server SHALL reject any string input that exceeds 1000 characters by returning HTTP status 400 with an error indicating which field exceeded the maximum length
5. IF a string input contains SQL metacharacters (single quotes, double quotes, semicolons, or comment sequences), THEN THE API_Server SHALL neutralize those characters before using the value in any database operation, ensuring the literal value is stored without executing unintended SQL commands

### Requirement 13: Database Schema SQL Script

**User Story:** As a developer, I want a standalone SQL script that creates the complete database schema, so that I can set up the database independently.

#### Acceptance Criteria

1. THE System SHALL provide a SQL script file that creates the students table with columns and constraints as defined in Requirement 1 (id, first_name, last_name, email, date_of_birth, enrollment_date with all type, NOT NULL, UNIQUE, and DEFAULT constraints) and the marks table with columns and constraints as defined in Requirement 2 (id, student_id, subject, marks with all type, NOT NULL, and foreign key constraints)
2. THE SQL script SHALL be idempotent by using CREATE TABLE IF NOT EXISTS statements so that executing the script multiple times against the same database produces no errors and does not alter existing data
3. THE SQL script SHALL include the foreign key constraint on marks.student_id referencing students.id with ON DELETE CASCADE
4. THE SQL script SHALL create the students table before the marks table to satisfy the foreign key dependency
5. WHEN the SQL script is executed against a fresh PostgreSQL database, THE System SHALL complete without errors and produce a schema where both tables are queryable
