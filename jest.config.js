const { transformIgnorePatterns } = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  // El SDK de Appwrite resuelve MQTT a una entrada ESM en React Native.
  transformIgnorePatterns: transformIgnorePatterns.map((patron) => patron.replace('standard-navigation', 'standard-navigation|mqtt')),
  testMatch: ['<rootDir>/src/**/*.prueba.ts'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
