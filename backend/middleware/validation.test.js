const { validateStudentBody, validateMarksBody, isValidEmail, validateIdParam, validatePaginationParams, sanitizeInputs, containsSqlMetachars } = require('./validation');

// Helper to create mock req/res/next
function createMocks(body = {}) {
    const req = { body };
    const res = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.body = data;
            return this;
        }
    };
    const next = jest.fn();
    return { req, res, next };
}

describe('validateStudentBody', () => {
    test('passes valid student data to next()', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.statusCode).toBeNull();
    });

    test('returns 400 when first_name is missing', () => {
        const { req, res, next } = createMocks({
            last_name: 'Doe',
            email: 'john@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.error).toBe('Validation failed');
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'first_name' })
            ])
        );
    });

    test('returns 400 when all required fields are missing', () => {
        const { req, res, next } = createMocks({});

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details.length).toBeGreaterThanOrEqual(3);

        const fields = res.body.details.map(d => d.field);
        expect(fields).toContain('first_name');
        expect(fields).toContain('last_name');
        expect(fields).toContain('email');
    });

    test('collects ALL validation errors (non-fail-fast)', () => {
        const { req, res, next } = createMocks({
            first_name: '',
            last_name: '',
            email: 'invalid-email'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        // Should have errors for first_name, last_name, and email format
        expect(res.body.details.length).toBeGreaterThanOrEqual(3);
    });

    test('rejects first_name exceeding 100 characters', () => {
        const { req, res, next } = createMocks({
            first_name: 'a'.repeat(101),
            last_name: 'Doe',
            email: 'john@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'first_name', message: expect.stringContaining('100') })
            ])
        );
    });

    test('rejects last_name exceeding 100 characters', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'a'.repeat(101),
            email: 'john@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'last_name', message: expect.stringContaining('100') })
            ])
        );
    });

    test('rejects email exceeding 255 characters', () => {
        const localPart = 'a'.repeat(60);
        const domain = 'b'.repeat(190) + '.com';
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: `${localPart}@${domain}`
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'email' })
            ])
        );
    });

    test('rejects any string input exceeding 1000 characters', () => {
        const { req, res, next } = createMocks({
            first_name: 'a'.repeat(1001),
            last_name: 'Doe',
            email: 'john@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'first_name', message: expect.stringContaining('1000') })
            ])
        );
    });

    test('rejects invalid email format - no @ symbol', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'invalidemail.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'email', message: 'Email format is invalid' })
            ])
        );
    });

    test('rejects invalid email format - multiple @ symbols', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'user@@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'email', message: 'Email format is invalid' })
            ])
        );
    });

    test('rejects invalid email format - empty local part', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: '@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('rejects invalid email format - no dot in domain', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'user@localhost'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('rejects email with local part exceeding 64 characters', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'a'.repeat(65) + '@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('accepts valid email with exactly 64 char local part', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'a'.repeat(64) + '@example.com'
        });

        validateStudentBody(req, res, next);
        expect(next).toHaveBeenCalled();
    });
});

describe('isValidEmail', () => {
    test('accepts valid emails', () => {
        expect(isValidEmail('user@example.com')).toBe(true);
        expect(isValidEmail('test.user@domain.co.uk')).toBe(true);
        expect(isValidEmail('a@b.c')).toBe(true);
    });

    test('rejects emails without @', () => {
        expect(isValidEmail('userexample.com')).toBe(false);
    });

    test('rejects emails with multiple @', () => {
        expect(isValidEmail('user@@example.com')).toBe(false);
        expect(isValidEmail('user@name@example.com')).toBe(false);
    });

    test('rejects emails with empty local part', () => {
        expect(isValidEmail('@example.com')).toBe(false);
    });

    test('rejects emails with local part > 64 chars', () => {
        expect(isValidEmail('a'.repeat(65) + '@example.com')).toBe(false);
    });

    test('rejects emails without dot in domain', () => {
        expect(isValidEmail('user@localhost')).toBe(false);
    });

    test('rejects emails exceeding 254 total characters', () => {
        const local = 'a'.repeat(64);
        const domain = 'b'.repeat(186) + '.com';
        expect(isValidEmail(local + '@' + domain)).toBe(false);
    });

    test('rejects non-string inputs', () => {
        expect(isValidEmail(null)).toBe(false);
        expect(isValidEmail(undefined)).toBe(false);
        expect(isValidEmail(123)).toBe(false);
    });
});


describe('validateMarksBody', () => {
    // Helper to create mock req/res/next
    function createMocks(body = {}) {
        const req = { body };
        const res = {
            statusCode: null,
            body: null,
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(data) {
                this.body = data;
                return this;
            }
        };
        const next = jest.fn();
        return { req, res, next };
    }

    test('passes valid marks data to next()', () => {
        const { req, res, next } = createMocks({
            subject: 'Mathematics',
            marks: 85
        });

        validateMarksBody(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.statusCode).toBeNull();
    });

    test('passes with marks value of 0 (boundary)', () => {
        const { req, res, next } = createMocks({
            subject: 'Physics',
            marks: 0
        });

        validateMarksBody(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('passes with marks value of 100 (boundary)', () => {
        const { req, res, next } = createMocks({
            subject: 'Chemistry',
            marks: 100
        });

        validateMarksBody(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('returns 400 when subject is missing', () => {
        const { req, res, next } = createMocks({
            marks: 75
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.error).toBe('Validation failed');
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'subject', message: 'Subject is required' })
            ])
        );
    });

    test('returns 400 when marks is missing', () => {
        const { req, res, next } = createMocks({
            subject: 'English'
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'marks', message: 'Marks is required' })
            ])
        );
    });

    test('returns 400 when both subject and marks are missing', () => {
        const { req, res, next } = createMocks({});

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details.length).toBe(2);

        const fields = res.body.details.map(d => d.field);
        expect(fields).toContain('subject');
        expect(fields).toContain('marks');
    });

    test('returns 400 when subject is empty string', () => {
        const { req, res, next } = createMocks({
            subject: '',
            marks: 50
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'subject', message: 'Subject is required' })
            ])
        );
    });

    test('returns 400 when subject is whitespace only', () => {
        const { req, res, next } = createMocks({
            subject: '   ',
            marks: 50
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'subject', message: 'Subject is required' })
            ])
        );
    });

    test('returns 400 when subject exceeds 100 characters', () => {
        const { req, res, next } = createMocks({
            subject: 'a'.repeat(101),
            marks: 50
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'subject', message: 'Subject must not exceed 100 characters' })
            ])
        );
    });

    test('passes with subject of exactly 100 characters', () => {
        const { req, res, next } = createMocks({
            subject: 'a'.repeat(100),
            marks: 50
        });

        validateMarksBody(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('returns 400 when marks is not an integer (float)', () => {
        const { req, res, next } = createMocks({
            subject: 'Math',
            marks: 75.5
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'marks', message: 'Marks must be an integer' })
            ])
        );
    });

    test('returns 400 when marks is a string', () => {
        const { req, res, next } = createMocks({
            subject: 'Math',
            marks: 'fifty'
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'marks', message: 'Marks must be an integer' })
            ])
        );
    });

    test('returns 400 when marks is below 0', () => {
        const { req, res, next } = createMocks({
            subject: 'Math',
            marks: -1
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'marks', message: 'Marks must be between 0 and 100' })
            ])
        );
    });

    test('returns 400 when marks is above 100', () => {
        const { req, res, next } = createMocks({
            subject: 'Math',
            marks: 101
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'marks', message: 'Marks must be between 0 and 100' })
            ])
        );
    });

    test('collects ALL validation errors (non-fail-fast)', () => {
        const { req, res, next } = createMocks({
            subject: '',
            marks: 'invalid'
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details.length).toBe(2);

        const fields = res.body.details.map(d => d.field);
        expect(fields).toContain('subject');
        expect(fields).toContain('marks');
    });

    test('returns 400 when subject is not a string', () => {
        const { req, res, next } = createMocks({
            subject: 123,
            marks: 50
        });

        validateMarksBody(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'subject', message: 'Subject must be a string' })
            ])
        );
    });
});

// Helper to create mock req with params and query
function createParamsMocks(params = {}, query = {}) {
    const req = { params, query };
    const res = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.body = data;
            return this;
        }
    };
    const next = jest.fn();
    return { req, res, next };
}

describe('validateIdParam', () => {
    test('passes valid positive integer ID', () => {
        const { req, res, next } = createParamsMocks({ id: '1' });
        validateIdParam(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.statusCode).toBeNull();
    });

    test('passes large positive integer ID', () => {
        const { req, res, next } = createParamsMocks({ id: '9999' });
        validateIdParam(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('returns 400 for zero ID', () => {
        const { req, res, next } = createParamsMocks({ id: '0' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.error).toBe('Validation failed');
        expect(res.body.details).toEqual([
            { field: 'id', message: 'ID must be a positive integer' }
        ]);
    });

    test('returns 400 for negative ID', () => {
        const { req, res, next } = createParamsMocks({ id: '-5' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details[0].field).toBe('id');
    });

    test('returns 400 for float ID', () => {
        const { req, res, next } = createParamsMocks({ id: '3.5' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for non-numeric string ID', () => {
        const { req, res, next } = createParamsMocks({ id: 'abc' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for empty string ID', () => {
        const { req, res, next } = createParamsMocks({ id: '' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for special characters in ID', () => {
        const { req, res, next } = createParamsMocks({ id: '1; DROP TABLE students' });
        validateIdParam(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });
});

describe('validatePaginationParams', () => {
    test('passes when no pagination params are provided', () => {
        const { req, res, next } = createParamsMocks({}, {});
        validatePaginationParams(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(res.statusCode).toBeNull();
    });

    test('passes valid page and limit', () => {
        const { req, res, next } = createParamsMocks({}, { page: '1', limit: '10' });
        validatePaginationParams(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('passes page=1 and limit=100 (max)', () => {
        const { req, res, next } = createParamsMocks({}, { page: '1', limit: '100' });
        validatePaginationParams(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('passes when only page is provided', () => {
        const { req, res, next } = createParamsMocks({}, { page: '2' });
        validatePaginationParams(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('passes when only limit is provided', () => {
        const { req, res, next } = createParamsMocks({}, { limit: '25' });
        validatePaginationParams(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('returns 400 for non-numeric page', () => {
        const { req, res, next } = createParamsMocks({}, { page: 'abc' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.error).toBe('Validation failed');
        expect(res.body.details).toEqual([
            { field: 'page', message: 'Page must be a positive integer' }
        ]);
    });

    test('returns 400 for page less than 1', () => {
        const { req, res, next } = createParamsMocks({}, { page: '0' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details[0].field).toBe('page');
    });

    test('returns 400 for negative page', () => {
        const { req, res, next } = createParamsMocks({}, { page: '-1' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for non-numeric limit', () => {
        const { req, res, next } = createParamsMocks({}, { limit: 'xyz' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details[0].field).toBe('limit');
    });

    test('returns 400 for limit less than 1', () => {
        const { req, res, next } = createParamsMocks({}, { limit: '0' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for limit greater than 100', () => {
        const { req, res, next } = createParamsMocks({}, { limit: '101' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details[0].field).toBe('limit');
    });

    test('returns 400 for float page', () => {
        const { req, res, next } = createParamsMocks({}, { page: '1.5' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for float limit', () => {
        const { req, res, next } = createParamsMocks({}, { limit: '10.5' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('collects errors for both invalid page and limit', () => {
        const { req, res, next } = createParamsMocks({}, { page: 'abc', limit: '-5' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
        expect(res.body.details.length).toBe(2);
        const fields = res.body.details.map(d => d.field);
        expect(fields).toContain('page');
        expect(fields).toContain('limit');
    });

    test('returns 400 for empty string page', () => {
        const { req, res, next } = createParamsMocks({}, { page: '' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });

    test('returns 400 for empty string limit', () => {
        const { req, res, next } = createParamsMocks({}, { limit: '' });
        validatePaginationParams(req, res, next);
        expect(next).not.toHaveBeenCalled();
        expect(res.statusCode).toBe(400);
    });
});

describe('containsSqlMetachars', () => {
    test('detects single quotes', () => {
        expect(containsSqlMetachars("O'Brien")).toBe(true);
    });

    test('detects double quotes', () => {
        expect(containsSqlMetachars('say "hello"')).toBe(true);
    });

    test('detects semicolons', () => {
        expect(containsSqlMetachars('DROP TABLE; --')).toBe(true);
    });

    test('detects double-dash comment sequences', () => {
        expect(containsSqlMetachars('value -- comment')).toBe(true);
    });

    test('detects block comment opening', () => {
        expect(containsSqlMetachars('value /* comment')).toBe(true);
    });

    test('returns false for clean strings', () => {
        expect(containsSqlMetachars('John Doe')).toBe(false);
        expect(containsSqlMetachars('user@example.com')).toBe(false);
        expect(containsSqlMetachars('Computer Science 101')).toBe(false);
    });
});

describe('sanitizeInputs', () => {
    test('calls next() for body without SQL metacharacters', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('calls next() and passes through values containing single quotes unchanged', () => {
        const { req, res, next } = createMocks({
            first_name: "O'Brien",
            last_name: 'Doe',
            email: 'obrien@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
        // Values are NOT modified - parameterized queries handle safety
        expect(req.body.first_name).toBe("O'Brien");
    });

    test('calls next() and passes through values containing double quotes unchanged', () => {
        const { req, res, next } = createMocks({
            first_name: 'John "Johnny"',
            last_name: 'Doe',
            email: 'john@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(req.body.first_name).toBe('John "Johnny"');
    });

    test('calls next() and passes through values containing semicolons unchanged', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe; DROP TABLE students',
            email: 'john@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(req.body.last_name).toBe('Doe; DROP TABLE students');
    });

    test('calls next() and passes through values containing comment sequences unchanged', () => {
        const { req, res, next } = createMocks({
            first_name: 'John -- admin',
            last_name: 'Doe /* comment */',
            email: 'john@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(req.body.first_name).toBe('John -- admin');
        expect(req.body.last_name).toBe('Doe /* comment */');
    });

    test('calls next() when body is empty', () => {
        const { req, res, next } = createMocks({});

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('calls next() when body is undefined', () => {
        const req = {};
        const res = {
            statusCode: null,
            body: null,
            status(code) { this.statusCode = code; return this; },
            json(data) { this.body = data; return this; }
        };
        const next = jest.fn();

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
    });

    test('ignores non-string values in body', () => {
        const { req, res, next } = createMocks({
            first_name: 'John',
            marks: 95,
            active: true
        });

        sanitizeInputs(req, res, next);
        expect(next).toHaveBeenCalled();
        expect(req.body.marks).toBe(95);
        expect(req.body.active).toBe(true);
    });

    test('logs warning when SQL metacharacters are detected', () => {
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { req, res, next } = createMocks({
            first_name: "O'Brien",
            last_name: 'Doe',
            email: 'obrien@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(consoleSpy).toHaveBeenCalledWith(
            expect.stringContaining('SQL metacharacters')
        );
        consoleSpy.mockRestore();
    });

    test('does not log warning for clean strings', () => {
        const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => { });
        const { req, res, next } = createMocks({
            first_name: 'John',
            last_name: 'Doe',
            email: 'john@example.com'
        });

        sanitizeInputs(req, res, next);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });
});
