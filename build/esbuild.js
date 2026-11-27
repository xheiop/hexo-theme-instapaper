import * as esbuild from 'esbuild';
import { sassPlugin } from 'esbuild-sass-plugin';
import postcss from 'postcss';
import postcssPresetEnv from 'postcss-preset-env';
import pxtorem from 'postcss-pxtorem';

const isDev = process.argv[2] === 'dev';

const postcssProcessor = postcss([
  // postcss-preset-env 已内置 autoprefixer
  postcssPresetEnv({ stage: 0 }),
  pxtorem({
    rootValue: 16,
    propList: ['font', 'font-size', 'line-height', 'letter-spacing'],
  }),
]);

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: ['src/scripts/*.ts', 'src/style/index.scss'],
  outbase: 'src',
  outdir: 'source',
  bundle: true,
  minify: true,
  target: 'es2015',
  logLevel: 'info',
  plugins: [
    sassPlugin({
      async transform (source, _resolveDir, filePath) {
        const { css } = await postcssProcessor.process(source, { from: filePath });
        return css;
      },
    }),
  ],
};

if (isDev) {
  const { default: browserSync } = await import('browser-sync');
  const bs = browserSync.create();
  bs.init({ proxy: 'http://localhost:4000' });
  bs.watch('./layout/**/*.pug').on('change', () => bs.reload());

  const ctx = await esbuild.context({
    ...options,
    plugins: [
      ...options.plugins,
      {
        name: 'browser-sync-reload',
        setup (build) {
          build.onEnd((result) => {
            if (!result.errors.length) bs.reload();
          });
        },
      },
    ],
  });
  await ctx.watch();
} else {
  await esbuild.build(options);
}
