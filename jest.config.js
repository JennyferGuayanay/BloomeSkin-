module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.prueba.ts'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
