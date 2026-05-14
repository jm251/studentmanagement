import express from 'express';
import { validateIdParam, validateMarksBody, sanitizeInputs } from '../middleware/validation.js';
import { updateMark, deleteMark } from '../controllers/marksController.js';

const router = express.Router();

// PUT /api/marks/:id - Update a mark
router.put('/:id', validateIdParam, sanitizeInputs, validateMarksBody, updateMark);

// DELETE /api/marks/:id - Delete a mark
router.delete('/:id', validateIdParam, deleteMark);

export default router;
