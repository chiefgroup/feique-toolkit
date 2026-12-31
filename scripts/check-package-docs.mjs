import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
import { fileURLToPath } from 'node:url'

// 默认按公开导出名建目录。仅为协议入口和默认插件保留更易读的名称。
const aliases = new Map([
  ['@feique/toolkit/captcha-app-v3#useAliyunCaptcha', 'captcha-app-v3'],
  ['@feique/toolkit/captcha-v3#AliyunCaptchaController', 'captcha-v3'],
  ['@feique/vue2#default', 'install'],
])
const indexes = ['README.md', 'AGENTS.md']
const destination = process.argv[2]

for (const pkg of ['toolkit', 'vue2', 'vue3']) {
  const root = new URL(`../packages/${pkg}/`, import.meta.url)
  const args = destination ? ['--pack-destination', destination] : ['--dry-run']
  const report = execFileSync('pnpm', ['pack', '--json', ...args], {
    cwd: fileURLToPath(root),
    encoding: 'utf8',
  })
  const { files, manifest } = JSON.parse(report)
  const packed = new Set(files.map(({ path }) => path))
  const requireFile = (file) => assert(packed.has(file), `${manifest.name} 未打包 ${file}`)
  const docs = new Map()
  const guides = readdirSync(new URL('docs/', root), { recursive: true })
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/${file.replaceAll('\\', '/')}`)

  for (const file of [...indexes, ...guides]) {
    requireFile(file)
    const text = readFileSync(new URL(file, root), 'utf8').trim()
    assert(/^# .+\n+[\s\S]+/.test(text), `${pkg}/${file} 缺少标题或正文`)
    docs.set(file, text)
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(link)) continue
      const target = posix.join(posix.dirname(file), link.split('#')[0])
      assert(packed.has(target), `${pkg}/${file} 的链接未打包或失效：${link}`)
    }
  }

  // 从实际 ESM 入口发现新增工具和组件，不依赖手写导出清单。
  if (pkg === 'toolkit') {
    const app = manifest.exports['./captcha-app-v3']
    assert(app, '缺少微信小程序 V3 入口')
    requireFile('docs/captcha-app-v3/uniapp-config.md')
    for (const file of [app.import.types, app.require.types, app.require.default])
      requireFile(file.slice(2))
  }
  if (pkg === 'vue3') {
    assert.equal(manifest.exports['./dist/index.css'], './dist/index.css', 'Vue 3 样式入口未开放')
  }
  const seen = new Set()
  for (const [subpath, entry] of Object.entries(manifest.exports)) {
    const specifier = manifest.name + subpath.slice(1)
    const target = entry.import?.default ?? entry.import ?? entry
    requireFile(target.slice(2))
    if (target.endsWith('.css')) continue
    const api = await import(new URL(target, root))
    for (const name of Object.keys(api)) {
      const key = `${specifier}#${name}`
      const dir = aliases.get(key) ?? name
      assert(!seen.has(dir), `${key} 需要独立文档目录，请在 aliases 指定`)
      seen.add(dir)
      for (const page of ['README.md', 'NOTES.md']) {
        const file = `docs/${dir}/${page}`
        requireFile(file)
        for (const index of indexes) {
          const row = docs
            .get(index)
            .split('\n')
            .find((line) => line.includes('`' + name + '`') && line.includes(`](./${file})`))
          assert(row, `${pkg}/${index} 缺少 ${key} 到 ./${file} 的索引`)
        }
      }
      const readme = docs.get(`docs/${dir}/README.md`)
      assert(readme.includes(specifier), `${key} 接入文档缺少导入路径`)
      assert.notEqual(readme, docs.get(`docs/${dir}/NOTES.md`), `${key} 两份文档不能相同`)
    }
  }
  console.log(
    `${manifest.name}@${manifest.version}: ${seen.size} 个导出，${docs.size} 份文档，打包与链接检查通过`,
  )
}
