import vitals from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'out/**', '.wrangler/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts'] },
  ...vitals,
  ...ts,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      '@typescript-eslint/no-unused-expressions': 'off',
      // Saved settings, the address bar and the simulation store are read after hydration, so an effect has to copy them into state.
      'react-hooks/set-state-in-effect': 'off',
      // Reports what the React Compiler would skip. The compiler is not used.
      'react-hooks/preserve-manual-memoization': 'off',
    },
  },
  {
    // Three.js objects are changed in place on every frame. These rules describe React Compiler limits, and the compiler is not used.
    files: ['src/scene/**'],
    rules: { 'react-hooks/immutability': 'off', 'react-hooks/refs': 'off' },
  },
];
export default config;
