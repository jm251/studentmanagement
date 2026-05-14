const { createMark, updateMark, deleteMark } = require('./marksController');
const db = require('../db/index');

// Mock the db module
jest.mock('../db/index');

describe('marksController.createMark', () => {
    let req, res;

    beforeEach(() => {
        req = {
            params: { id: '1' },
            body: { subject: 'Math', marks: 95 },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should create a mark and return 201 with the created record', async () => {
        const createdMark = { id: 1, student_id: 1, subject: 'Math', marks: 95 };
        db.query.mockResolvedValue({ rows: [createdMark] });

        await createMark(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO marks'),
            [1, 'Math', 95]
        );
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(createdMark);
    });

    it('should return 404 when student does not exist (FK violation)', async () => {
        const error = new Error('insert or update on table "marks" violates foreign key constraint');
        error.code = '23503';
        db.query.mockRejectedValue(error);

        await createMark(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Student not found' });
    });

    it('should return 409 when duplicate student+subject (unique constraint violation)', async () => {
        const error = new Error('duplicate key value violates unique constraint');
        error.code = '23505';
        db.query.mockRejectedValue(error);

        await createMark(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({ error: 'Marks record already exists for this student and subject' });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await createMark(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('marksController.updateMark', () => {
    let req, res;

    beforeEach(() => {
        req = {
            params: { id: '1' },
            body: { subject: 'Science', marks: 88 },
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        jest.clearAllMocks();
    });

    it('should update a mark and return 200 with the updated record', async () => {
        const updatedMark = { id: 1, student_id: 1, subject: 'Science', marks: 88 };
        db.query.mockResolvedValue({ rows: [updatedMark] });

        await updateMark(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('UPDATE marks SET subject = $1, marks = $2 WHERE id = $3'),
            ['Science', 88, 1]
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedMark);
    });

    it('should return 404 when mark does not exist', async () => {
        db.query.mockResolvedValue({ rows: [] });

        await updateMark(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Mark not found' });
    });

    it('should return 409 when update causes duplicate student+subject', async () => {
        const error = new Error('duplicate key value violates unique constraint');
        error.code = '23505';
        db.query.mockRejectedValue(error);

        await updateMark(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({ error: 'Marks record already exists for this student and subject' });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await updateMark(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});


describe('marksController.deleteMark', () => {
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

    it('should delete a mark and return 200 with success message', async () => {
        db.query.mockResolvedValue({ rows: [{ id: 1 }] });

        await deleteMark(req, res);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('DELETE FROM marks WHERE id = $1'),
            [1]
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ message: 'Mark deleted successfully' });
    });

    it('should return 404 when mark does not exist', async () => {
        db.query.mockResolvedValue({ rows: [] });

        await deleteMark(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Mark not found' });
    });

    it('should return 500 when database is unreachable', async () => {
        db.query.mockRejectedValue(new Error('Connection refused'));

        await deleteMark(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});
