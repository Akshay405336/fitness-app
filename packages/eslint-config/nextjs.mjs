import baseConfig from './base.mjs';

export default [
  ...baseConfig,
  // Enforce frontend module boundaries
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/features/**'],
              message: 'Shared components must not import feature-specific modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/features/**', '@/components/*', '@/components/**'],
              message: 'Shared lib utilities must not depend on UI components or features.',
            },
          ],
        },
      ],
    },
  },
];
