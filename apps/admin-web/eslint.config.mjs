import nextjsConfig from '@fitness/eslint-config/nextjs';
import nextPlugin from 'eslint-config-next/core-web-vitals';

export default [
  ...nextPlugin,
  ...nextjsConfig,
  {
    ignores: ['.next/**', 'out/**', 'next-env.d.ts'],
  },
];
