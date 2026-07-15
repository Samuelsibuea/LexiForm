/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/src/tests/setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/tests/teardown.ts'],
  testMatch: ['**/tests/**/*.test.ts'],
  testTimeout: 20000,
  forceExit: true,
  detectOpenHandles: true,
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/tests/**',
    '!src/index.ts',
  ],
  coverageThreshold: {
    global: {
      statements: 92,
      branches: 72,
      functions: 97,
      lines: 94,
    },
  },
};
