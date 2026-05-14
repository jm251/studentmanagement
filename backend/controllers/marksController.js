import db from '../db/index.js';

/**
 * Create a new marks record for a student.
 * POST /api/students/:id/marks
 */
export async function createMark(req, res) {
    const studentId = parseInt(req.params.id, 10);
    const { subject, marks } = req.body;

    try {
        const result = await db.query(
            `INSERT INTO marks (student_id, subject, marks)
             VALUES ($1, $2, $3)
             RETURNING id, student_id, subject, marks`,
            [studentId, subject, marks]
        );

        return res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23503') {
            return res.status(404).json({ error: 'Student not found' });
        }
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Marks record already exists for this student and subject' });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Update an existing marks record.
 * PUT /api/marks/:id
 */
export async function updateMark(req, res) {
    const markId = parseInt(req.params.id, 10);
    const { subject, marks } = req.body;

    try {
        const result = await db.query(
            `UPDATE marks SET subject = $1, marks = $2 WHERE id = $3 RETURNING id, student_id, subject, marks`,
            [subject, marks, markId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Mark not found' });
        }

        return res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Marks record already exists for this student and subject' });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Delete a marks record.
 * DELETE /api/marks/:id
 */
export async function deleteMark(req, res) {
    const markId = parseInt(req.params.id, 10);

    try {
        const result = await db.query(
            `DELETE FROM marks WHERE id = $1 RETURNING id`,
            [markId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Mark not found' });
        }

        return res.status(200).json({ message: 'Mark deleted successfully' });
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error' });
    }
}
