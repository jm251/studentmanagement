import db from '../db/index.js';

/**
 * Create a new student record.
 * POST /api/students
 */
export async function createStudent(req, res) {
    const { first_name, last_name, email, date_of_birth } = req.body;

    try {
        const result = await db.query(
            `INSERT INTO students (first_name, last_name, email, date_of_birth)
             VALUES ($1, $2, $3, $4)
             RETURNING id, first_name, last_name, email, date_of_birth, enrollment_date`,
            [first_name, last_name, email, date_of_birth || null]
        );

        return res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email is already in use' });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Get all students with pagination.
 * GET /api/students
 */
export async function getAllStudents(req, res) {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;

    try {
        const countResult = await db.query('SELECT COUNT(*) FROM students');
        const total = parseInt(countResult.rows[0].count, 10);
        const totalPages = Math.ceil(total / limit);

        const result = await db.query(
            `SELECT id, first_name, last_name, email, date_of_birth, enrollment_date
             FROM students
             ORDER BY enrollment_date DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        return res.status(200).json({
            data: result.rows,
            pagination: {
                total,
                page,
                totalPages,
                limit,
            },
        });
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Get a single student by ID, including associated marks.
 * GET /api/students/:id
 */
export async function getStudentById(req, res) {
    const { id } = req.params;

    try {
        const studentResult = await db.query(
            `SELECT id, first_name, last_name, email, date_of_birth, enrollment_date
             FROM students WHERE id = $1`,
            [id]
        );

        if (studentResult.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const student = studentResult.rows[0];

        const marksResult = await db.query(
            `SELECT id, student_id, subject, marks
             FROM marks WHERE student_id = $1`,
            [id]
        );

        student.marks = marksResult.rows;

        return res.status(200).json(student);
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Update an existing student record.
 * PUT /api/students/:id
 */
export async function updateStudent(req, res) {
    const { id } = req.params;
    const { first_name, last_name, email, date_of_birth } = req.body;

    try {
        const result = await db.query(
            `UPDATE students SET first_name = $1, last_name = $2, email = $3, date_of_birth = $4 WHERE id = $5 RETURNING *`,
            [first_name, last_name, email, date_of_birth || null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }

        return res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email is already in use' });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * Delete a student by ID.
 * DELETE /api/students/:id
 */
export async function deleteStudent(req, res) {
    const { id } = req.params;

    try {
        const result = await db.query(
            'DELETE FROM students WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }

        return res.status(200).json({ message: 'Student deleted successfully' });
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error' });
    }
}
