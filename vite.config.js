import { defineConfig } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { modelFiles, particleFiles } from './ModelFiles.js'

// Keep the ordinary Vite build and an additional self-contained file:// edition.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1200,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'offline-edition',
      apply: 'build',
      async writeBundle(options, bundle) {
        const entries = Object.values(bundle)
        const code = entries.find((e) => e.type === 'chunk' && e.isEntry)
        const css = entries.find((e) => e.fileName.endsWith('.css'))
        if (!code || !css || code.imports.length) throw new Error('离线版需要独立 JS 和 CSS 输出')
        const html = String(bundle['index.html'].source)
        const license = await readFile('node_modules/three/LICENSE', 'utf8')
        const credits = await readFile('public/models/CREDITS.txt', 'utf8')
        const encoded = await Promise.all(
          Object.entries(modelFiles).map(async ([key, file]) => {
            const bytes = await readFile(join('public', 'models', file))
            if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(8) !== bytes.length)
              throw Error('无效的 GLB 文件 ' + file)
            return (
              '<script type="application/octet-stream" id="glb-' +
              key +
              '">' +
              bytes.toString('base64') +
              '</script>'
            )
          }),
        )
        for (const [key, file] of [
          ['sound-foley', 'public/audio/foley.wav'],
          ['sound-archive', 'public/audio/archive.wav'],
          ...particleFiles.map((name) => ['fx-' + name, 'public/particles/' + name + '.png']),
        ]) {
          const bytes = await readFile(file)
          encoded.push(
            '<script type="application/octet-stream" id="' +
              key +
              '">' +
              bytes.toString('base64') +
              '</script>',
          )
        }
        const packed = html
          .replace('</body>', () => encoded.join('\n') + '\n</body>')
          .replace(/<link[^>]+href="[^"]+\.css"[^>]*>/, () => '<style>' + css.source + '</style>')
          .replace(
            /<script[^>]+src="[^"]+\.js"[^>]*><\/script>/,
            () =>
              '<script type="module">\n/* ' +
              license +
              '\n' +
              credits +
              ' */\n' +
              code.code.replace(/<\/script/gi, '<\\/script') +
              '\n</script>',
          )
        if (!packed.includes('class="play"') || packed.includes('./assets/'))
          throw new Error('离线版打包不完整')
        await writeFile(join(options.dir, '末日囤货.html'), packed)
      },
    },
  ],
})
