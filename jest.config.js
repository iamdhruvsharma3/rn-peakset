module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src'],
  watchman: false,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/work/', '/ios/', '/android/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/app/**',
    '!src/**/*.d.ts',
  ],
};
