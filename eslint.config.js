const { defineConfig } = require('eslint/config');
const configuracionExpo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  configuracionExpo,
  { ignores: ['dist/**', 'web-build/**', 'coverage/**', 'src/uniwind-env.d.ts'] },
]);
