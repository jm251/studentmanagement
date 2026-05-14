import express from 'express';
import { sanitizeInputs, validateStudentBody, validatePaginationParams, validateIdParam, validateMarksBody } from '../middleware/validation.js';
import { createStudent, getAllStudents, getStudentById, updateStudent, deleteStudent } from '../controllers/studentController.js';
import { createMark } from '../controllers/marksController.js';

const router = express.Router();

// GET /api/students - Get all students with pagination
router.get('/', validatePaginationParams, getAllStudents);

// GET /api/students/:id - Get a single student by ID with marks
router.get('/:id', validateIdParam, getStudentById);

// POST /api/students - Create a new student
router.post('/', sanitizeInputs, validateStudentBody, createStudent);

// PUT /api/students/:id - Update a student
router.put('/:id', validateIdParam, sanitizeInputs, validateStudentBody, updateStudent);

// DELETE /api/students/:id - Delete a student
router.delete('/:id', validateIdParam, deleteStudent);

// POST /api/students/:id/marks - Create a mark for a student
router.post('/:id/marks', validateIdParam, sanitizeInputs, validateMarksBody, createMark);

export default router;
