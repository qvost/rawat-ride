import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { buildSvg } from 'runeicons'

// Keep the notices and recording credits with the offline file when it is moved.
const notices = ['three', 'runeicons', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/noto-sans-devanagari']
  .map(pkg => pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .concat(readFileSync('src/voices/sources.txt', 'utf8')).join('\n\n')

// Resolve Rune icons at build time so the offline game only contains the icons it uses.
export default defineConfig(({mode}) => ({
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
  }, mode === 'offline' && viteSingleFile(), {
    name: 'rawat-credits',
    apply: 'build',
    transformIndexHtml: () => [{tag: 'script', injectTo: 'body', attrs: {type: 'text/plain', id: 'credits'}, children: notices}],
  }, mode !== 'offline' && {
    name: 'rawat-preload',
    // Both resources otherwise wait for the JS bundle to finish executing.
    transformIndexHtml: (_, {bundle}) => Object.keys(bundle ?? {})
      .filter(path => path.startsWith('assets/face-') || (path.includes('noto-sans-devanagari') && path.endsWith('.woff2')))
      .map(path => ({tag: 'link', injectTo: 'head', attrs: {
        rel: 'preload', href: '/' + path, as: path.endsWith('.woff2') ? 'font' : 'image', crossorigin: 'anonymous',
      }})),
  }],
  build: {
    target: 'es2022',
    ...(mode !== 'offline' && {
      // Ship both opening lines with the game so the first tap needs no round trip.
      assetsInlineLimit: (file: string) => /\/(test-ride|start)\.mp3$/.test(file) ? true : undefined,
      rollupOptions: {output: {
        manualChunks(id: string) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/loaders/GLTFLoader.js')) return 'boss-loader'
          if (id.includes('/node_modules/three/')) return 'three'
        },
      }},
    }),
  },
  server: { watch: { ignored: ['**/checks/**', '**/Rawat-Rush.html', '**/Rawat-Ride.html', '**/models/**'] } }
}))
