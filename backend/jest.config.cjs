/** @type {import('jest').Config} */
module.exports = {
    transform: {
        '^.+\\.js$': 'babel-jest',
    },
    transformIgnorePatterns: [
        '/node_modules/',
    ],
    moduleFileExtensions: ['js', 'cjs', 'mjs', 'json'],
    testMatch: ['**/*.test.js'],
};
