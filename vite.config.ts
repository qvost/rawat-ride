import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { buildSvg } from 'runeicons'

// Keep the notices and recording credits with the offline file when it is moved.
const notices = ['three', 'runeicons', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/noto-sans-devanagari']
  .map(pkg => pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .concat(readFileSync('src/voices/sources.txt', 'utf8')).join('\n\n')

// Resolve Rune icons at build time so the offline game only contains the icons it uses.
export default defineConfig({
  plugins: [{
    name: 'rawat-icons',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replace(/<i data-icon="([a-z0-9-]+)"><[/]i>/g, (_, name: string) => {
        const svg = buildSvg(name)
        if (!svg) throw new Error('Unknown icon ' + name)
        return svg
      })
    }
  }, viteSingleFile(), {
    name: 'rawat-credits',
    apply: 'build',
    transformIndexHtml: () => [{tag: 'script', attrs: {type: 'text/plain', id: 'credits'}, children: notices}],
  }],
  build: { target: 'es2022' },
  server: { watch: { ignored: ['**/checks/**', '**/Rawat-Rush.html', '**/models/**'] } }
})
