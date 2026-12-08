import nestjsConfig from '@fitness/eslint-config/nestjs';

export default [
  ...nestjsConfig,
  {
    ignores: ['dist/**', 'src/generated/**'],
  },
];
