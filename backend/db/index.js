import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('supabase')
        ? { rejectUnauthorized: false }
        : false,
});

/**
 * Execute a parameterized query against the database.
 * @param {string} text - SQL query string with $1, $2, ... placeholders
 * @param {Array} params - Array of parameter values
 * @returns {Promise<import('pg').QueryResult>} Query result
 */
const query = (text, params) => {
    return pool.query(text, params);
};

export { pool, query };
export default { pool, query };
