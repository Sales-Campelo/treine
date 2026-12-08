// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Schemas Zod usam o padrão "valor + tipo com o mesmo nome" (`const Prescription = z…` +
    // `type Prescription = z.infer<…>`), que o TypeScript permite. Redeclarações reais já são erro do `tsc`;
    // o typescript-eslint recomenda não usar esta regra em projetos TypeScript.
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-redeclare': 'off',
    },
  },
]);
