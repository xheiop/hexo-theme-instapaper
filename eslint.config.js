import neostandard, { plugins } from 'neostandard';

export default [
  ...neostandard({
    ts: true,
    semi: true,
    ignores: ['source/**'],
  }),
  {
    plugins: { '@stylistic': plugins['@stylistic'] },
    rules: {
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
    },
  },
];
