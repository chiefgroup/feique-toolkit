import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/captcha-v3/index.ts', 'src/captcha-app-v3/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  minify: false,
  target: 'es2020',
  outDir: 'dist',
  outExtension({ format }) {
    return { js: format === 'esm' ? '.js' : '.cjs' }
  },
})
