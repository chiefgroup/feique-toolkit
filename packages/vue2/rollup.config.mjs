import { nodeResolve } from '@rollup/plugin-node-resolve'
import esbuild from 'rollup-plugin-esbuild'
import vue from 'rollup-plugin-vue'

export default {
  input: 'src/index.js',
  external: ['vue'],
  output: [
    { file: 'dist/index.js', format: 'es', sourcemap: true },
    { file: 'dist/index.cjs', format: 'cjs', exports: 'named', sourcemap: true },
  ],
  plugins: [
    nodeResolve({ extensions: ['.js', '.vue'] }),
    vue({ css: true }),
    esbuild({ target: 'es2019', minify: false }),
  ],
}
