/**
 * Validation middleware for the Student Management System API.
 * Collects ALL validation errors before responding (non-fail-fast).
 */

const MAX_STRING_LENGTH = 1000;

// SQL metacharacter pattern: detects single quotes, double quotes, semicolons,
// and comment sequences (-- or block comments).
const SQL_METACHAR_PATTERN = /['";]|--|\/\*/;

/**
 * Checks if a string contains SQL metacharacters.
 * @param {string} value - The string to check
 * @returns {boolean} True if SQL metacharacters are detected
 */
export function containsSqlMetachars(value) {
    return SQL_METACHAR_PATTERN.test(value);
}

/**
 * Defense-in-depth middleware for SQL injection prevention.
 */
export function sanitizeInputs(req, res, next) {
    if (req.body && typeof req.body === 'object') {
        for (const [key, value] of Object.entries(req.body)) {
            if (typeof value === 'string' && containsSqlMetachars(value)) {
                console.warn(
                    `[SQL Sanitization] Detected SQL metacharacters in field "${key}". ` +
                    `Value is passed through safely via parameterized queries.`
                );
            }
        }
    }
    next();
}

/**
 * Validates email format according to requirements:
 * - Exactly one "@" character
 * - Non-empty local part of no more than 64 characters
 * - Domain part containing at least one "." with total email length ≤254 characters
 */
export function isValidEmail(email) {
    if (typeof email !== 'string') return false;

    const atCount = (email.match(/@/g) || []).length;
    if (atCount !== 1) return false;

    const atIndex = email.indexOf('@');
    const localPart = email.substring(0, atIndex);
    const domainPart = email.substring(atIndex + 1);

    if (localPart.length === 0) return false;
    if (localPart.length > 64) return false;
    if (!domainPart.includes('.')) return false;
    if (domainPart.length === 0) return false;
    if (email.length > 254) return false;

    return true;
}

/**
 * Validates student body for create and update operations.
 */
export function validateStudentBody(req, res, next) {
    const errors = [];
    const { first_name, last_name, email } = req.body;

    if (typeof first_name === 'string' && first_name.length > MAX_STRING_LENGTH) {
        errors.push({ field: 'first_name', message: 'First name exceeds maximum length of 1000 characters' });
    }
    if (typeof last_name === 'string' && last_name.length > MAX_STRING_LENGTH) {
        errors.push({ field: 'last_name', message: 'Last name exceeds maximum length of 1000 characters' });
    }
    if (typeof email === 'string' && email.length > MAX_STRING_LENGTH) {
        errors.push({ field: 'email', message: 'Email exceeds maximum length of 1000 characters' });
    }

    if (!first_name || (typeof first_name === 'string' && first_name.trim() === '')) {
        errors.push({ field: 'first_name', message: 'First name is required' });
    }
    if (!last_name || (typeof last_name === 'string' && last_name.trim() === '')) {
        errors.push({ field: 'last_name', message: 'Last name is required' });
    }
    if (!email || (typeof email === 'string' && email.trim() === '')) {
        errors.push({ field: 'email', message: 'Email is required' });
    }

    if (typeof first_name === 'string' && first_name.length > 100 && first_name.length <= MAX_STRING_LENGTH) {
        errors.push({ field: 'first_name', message: 'First name must not exceed 100 characters' });
    }
    if (typeof last_name === 'string' && last_name.length > 100 && last_name.length <= MAX_STRING_LENGTH) {
        errors.push({ field: 'last_name', message: 'Last name must not exceed 100 characters' });
    }
    if (typeof email === 'string' && email.length > 255 && email.length <= MAX_STRING_LENGTH) {
        errors.push({ field: 'email', message: 'Email must not exceed 255 characters' });
    }

    if (typeof email === 'string' && email.trim() !== '' && email.length <= MAX_STRING_LENGTH) {
        if (!isValidEmail(email)) {
            errors.push({ field: 'email', message: 'Email format is invalid' });
        }
    }

    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
}

/**
 * Validates marks body for create and update operations.
 */
export function validateMarksBody(req, res, next) {
    const errors = [];
    const { subject, marks } = req.body;

    if (subject === undefined || subject === null || subject === '') {
        errors.push({ field: 'subject', message: 'Subject is required' });
    } else if (typeof subject !== 'string') {
        errors.push({ field: 'subject', message: 'Subject must be a string' });
    } else if (subject.trim() === '') {
        errors.push({ field: 'subject', message: 'Subject is required' });
    } else if (subject.length > 100) {
        errors.push({ field: 'subject', message: 'Subject must not exceed 100 characters' });
    }

    if (marks === undefined || marks === null || marks === '') {
        errors.push({ field: 'marks', message: 'Marks is required' });
    } else if (typeof marks !== 'number' || !Number.isInteger(marks)) {
        errors.push({ field: 'marks', message: 'Marks must be an integer' });
    } else if (marks < 0 || marks > 100) {
        errors.push({ field: 'marks', message: 'Marks must be between 0 and 100' });
    }

    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
}

/**
 * Validates that the :id path parameter is a positive integer.
 */
export function validateIdParam(req, res, next) {
    const { id } = req.params;
    const errors = [];

    const parsed = Number(id);
    if (id === undefined || id === null || id === '' || isNaN(parsed) || !Number.isInteger(parsed) || parsed < 1) {
        errors.push({ field: 'id', message: 'ID must be a positive integer' });
    }

    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
}

/**
 * Validates pagination query parameters (page and limit).
 */
export function validatePaginationParams(req, res, next) {
    const errors = [];
    const { page, limit } = req.query;

    if (page !== undefined) {
        const parsedPage = Number(page);
        if (page === '' || isNaN(parsedPage) || !Number.isInteger(parsedPage) || parsedPage < 1) {
            errors.push({ field: 'page', message: 'Page must be a positive integer' });
        }
    }

    if (limit !== undefined) {
        const parsedLimit = Number(limit);
        if (limit === '' || isNaN(parsedLimit) || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
            errors.push({ field: 'limit', message: 'Limit must be an integer between 1 and 100' });
        }
    }

    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
}
