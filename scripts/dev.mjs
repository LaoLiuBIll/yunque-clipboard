import { spawn } from 'child_process'
import { build } from 'esbuild'
import { createServer } from 'vite'

const sharedConfig = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['electron', 'sql.js'],
  sourcemap: true,
  logLevel: 'info',
}

async function buildMain(watch = false) {
  const ctx = await build({
    ...sharedConfig,
    entryPoints: ['src/main/index.ts'],
    outfile: 'out/main/index.js',
    define: {
      'process.env.NODE_ENV': '"development"',
    },
    ...(watch ? { } : {}),
  })
  return ctx
}

async function buildPreload(watch = false) {
  const ctx = await build({
    ...sharedConfig,
    entryPoints: ['src/main/preload.ts'],
    outfile: 'out/preload/preload.js',
    define: {
      'process.env.NODE_ENV': '"development"',
    },
  })
  return ctx
}

async function main() {
  // Build main process and preload
  await buildMain()
  await buildPreload()

  // Start Vite dev server for renderer
  const viteServer = await createServer({
    configFile: 'vite.config.ts',
  })
  await viteServer.listen()
  const viteUrl = viteServer.resolvedUrls.local[0]
  console.log(`\n  Vite dev server running at: ${viteUrl}\n`)

  // Start Electron with the dev server URL
  const electronPath = (await import('electron')).default
  const env = { ...process.env, VITE_DEV_SERVER_URL: viteUrl }
  delete env.ELECTRON_RUN_AS_NODE
  const electronProcess = spawn(
    String(electronPath),
    ['.'],
    {
      stdio: 'inherit',
      env,
    }
  )

  electronProcess.on('close', () => {
    viteServer.close()
    process.exit()
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
