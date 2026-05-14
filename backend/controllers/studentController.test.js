const { createStudent, getAllStudents, getStudentById, updateStudent, deleteStudent } = require('./studentController');
const db = require('../db/index');

// Mock the db module
jest.mock('../db/index');

describe('studentController.createStudent', () => {
    let req, res;

    beforeEach(() => {
        req = {
            body: {
                first_name: 'John',
                last_name: 'Doe',
                email: 'john@example.com',
                date_of_birth: '2000-01-15',
            },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should create a student and return 201 with the created record', async () => {
        const createdStudent = {
            id: 1,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com',
            date_of_birth: '2000-01-15',
            enrollment_date: '2024-01-01',
        };
        db.query.mockResolvedValue({ rows: [createdStudent] });

        await createStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO students'),
            ['John', 'Doe', 'john@example.com', '2000-01-15']
        );
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(createdStudent);
    });

    it('should return 201 with null date_of_birth when not provided', async () => {
        delete req.body.date_of_birth;
        const createdStudent = {
            id: 2,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com',
            date_of_birth: null,
            enrollment_date: '2024-01-01',
        };
        db.query.mockResolvedValue({ rows: [createdStudent] });

        await createStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO students'),
            ['John', 'Doe', 'john@example.com', null]
        );
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(createdStudent);
    });

    it('should return 409 when email already exists (unique constraint violation)', async () => {
        const error = new Error('duplicate key value violates unique constraint');
        error.code = '23505';
        db.query.mockRejectedValue(error);

        await createStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({ error: 'Email is already in use' });
    });

    it('should return 500 when database is unreachable', async () => {
        const error = new Error('Connection refused');
        db.query.mockRejectedValue(error);

        await createStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('studentController.getAllStudents', () => {
    let req, res;

    beforeEach(() => {
        req = {
            query: {},
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should return paginated students with default page=1 and limit=10', async () => {
        const students = [
            { id: 1, first_name: 'Alice', last_name: 'Smith', email: 'alice@example.com', date_of_birth: null, enrollment_date: '2024-01-15' },
            { id: 2, first_name: 'Bob', last_name: 'Jones', email: 'bob@example.com', date_of_birth: '1999-05-20', enrollment_date: '2024-01-10' },
        ];
        db.query
            .mockResolvedValueOnce({ rows: [{ count: '2' }] }) // COUNT query
            .mockResolvedValueOnce({ rows: students }); // SELECT query

        await getAllStudents(req, res);

        expect(db.query).toHaveBeenCalledWith('SELECT COUNT(*) FROM students');
        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('ORDER BY enrollment_date DESC'),
            [10, 0]
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            data: students,
            pagination: {
                total: 2,
                page: 1,
                totalPages: 1,
                limit: 10,
            },
        });
    });

    it('should use provided page and limit query params', async () => {
        req.query = { page: '2', limit: '5' };
        db.query
            .mockResolvedValueOnce({ rows: [{ count: '12' }] })
            .mockResolvedValueOnce({ rows: [{ id: 6, first_name: 'Charlie', last_name: 'Brown', email: 'charlie@example.com', date_of_birth: null, enrollment_date: '2024-01-05' }] });

        await getAllStudents(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('LIMIT $1 OFFSET $2'),
            [5, 5]
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            data: expect.any(Array),
            pagination: {
                total: 12,
                page: 2,
                totalPages: 3,
                limit: 5,
            },
        });
    });

    it('should return empty data array when page exceeds total pages', async () => {
        req.query = { page: '5', limit: '10' };
        db.query
            .mockResolvedValueOnce({ rows: [{ count: '3' }] })
            .mockResolvedValueOnce({ rows: [] });

        await getAllStudents(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            data: [],
            pagination: {
                total: 3,
                page: 5,
                totalPages: 1,
                limit: 10,
            },
        });
    });

    it('should return empty data with zero total when no students exist', async () => {
        db.query
            .mockResolvedValueOnce({ rows: [{ count: '0' }] })
            .mockResolvedValueOnce({ rows: [] });

        await getAllStudents(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            data: [],
            pagination: {
                total: 0,
                page: 1,
                totalPages: 0,
                limit: 10,
            },
        });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await getAllStudents(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('studentController.getStudentById', () => {
    let req, res;

    beforeEach(() => {
        req = {
            params: { id: '1' },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should return student with marks array when student exists', async () => {
        const student = {
            id: 1,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com',
            date_of_birth: '2000-01-15',
            enrollment_date: '2024-01-01',
        };
        const marks = [
            { id: 1, student_id: 1, subject: 'Math', marks: 95 },
            { id: 2, student_id: 1, subject: 'Science', marks: 88 },
        ];
        db.query
            .mockResolvedValueOnce({ rows: [student] })
            .mockResolvedValueOnce({ rows: marks });

        await getStudentById(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('FROM students WHERE id = $1'),
            ['1']
        );
        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('FROM marks WHERE student_id = $1'),
            ['1']
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            ...student,
            marks,
        });
    });

    it('should return student with empty marks array when student has no marks', async () => {
        const student = {
            id: 1,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com',
            date_of_birth: '2000-01-15',
            enrollment_date: '2024-01-01',
        };
        db.query
            .mockResolvedValueOnce({ rows: [student] })
            .mockResolvedValueOnce({ rows: [] });

        await getStudentById(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            ...student,
            marks: [],
        });
    });

    it('should return 404 when student does not exist', async () => {
        db.query.mockResolvedValueOnce({ rows: [] });

        await getStudentById(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Student not found' });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await getStudentById(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('studentController.updateStudent', () => {
    let req, res;

    beforeEach(() => {
        req = {
            params: { id: '1' },
            body: {
                first_name: 'Jane',
                last_name: 'Smith',
                email: 'jane@example.com',
                date_of_birth: '1998-03-20',
            },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should update a student and return 200 with the updated record', async () => {
        const updatedStudent = {
            id: 1,
            first_name: 'Jane',
            last_name: 'Smith',
            email: 'jane@example.com',
            date_of_birth: '1998-03-20',
            enrollment_date: '2024-01-01',
        };
        db.query.mockResolvedValue({ rows: [updatedStudent] });

        await updateStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('UPDATE students SET'),
            ['Jane', 'Smith', 'jane@example.com', '1998-03-20', '1']
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedStudent);
    });

    it('should pass null for date_of_birth when not provided', async () => {
        delete req.body.date_of_birth;
        const updatedStudent = {
            id: 1,
            first_name: 'Jane',
            last_name: 'Smith',
            email: 'jane@example.com',
            date_of_birth: null,
            enrollment_date: '2024-01-01',
        };
        db.query.mockResolvedValue({ rows: [updatedStudent] });

        await updateStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('UPDATE students SET'),
            ['Jane', 'Smith', 'jane@example.com', null, '1']
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedStudent);
    });

    it('should return 404 when student does not exist', async () => {
        db.query.mockResolvedValue({ rows: [] });

        await updateStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Student not found' });
    });

    it('should return 409 when email already belongs to another student', async () => {
        const error = new Error('duplicate key value violates unique constraint');
        error.code = '23505';
        db.query.mockRejectedValue(error);

        await updateStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({ error: 'Email is already in use' });
    });

    it('should return 500 when database is unreachable', async () => {
        const error = new Error('Connection refused');
        db.query.mockRejectedValue(error);

        await updateStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('studentController.deleteStudent', () => {
    let req, res;

    beforeEach(() => {
        req = {
            params: { id: '1' },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should delete a student and return 200 with success message', async () => {
        db.query.mockResolvedValue({ rows: [{ id: 1 }] });

        await deleteStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            'DELETE FROM students WHERE id = $1 RETURNING id',
            ['1']
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ message: 'Student deleted successfully' });
    });

    it('should return 404 when student does not exist', async () => {
        db.query.mockResolvedValue({ rows: [] });

        await deleteStudent(req, res);

        expect(db.query).toHaveBeenCalledWith(
            'DELETE FROM students WHERE id = $1 RETURNING id',
            ['1']
        );
        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Student not found' });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await deleteStudent(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});
