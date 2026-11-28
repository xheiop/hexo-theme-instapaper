import neostandard, { plugins } from 'neostandard';

export default [
  ...neostandard({
    ts: true,
    semi: true,
    ignores: ['source/**'],
  }),
  {
    // 主题的 Hexo 脚本：由 Hexo 以 CommonJS 方式加载，全局有 hexo
    files: ['scripts/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { hexo: 'readonly' },
    },
  },
  {
    plugins: { '@stylistic': plugins['@stylistic'] },
    rules: {
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
    },
  },
];
