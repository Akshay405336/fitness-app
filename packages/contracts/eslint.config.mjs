import baseConfig from '@fitness/eslint-config/base';

export default [
  ...baseConfig,
  {
    ignores: ['dist/**'],
  },
];
