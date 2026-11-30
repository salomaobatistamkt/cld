module.exports = {
  testEnvironment: 'node',
  transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx', esModuleInterop: true, strict: true, isolatedModules: true, rootDir: '.' }, diagnostics: false }] },
  testMatch: ['**/__tests__/**/*.test.ts'],
};
