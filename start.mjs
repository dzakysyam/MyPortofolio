// One-command native launch. Use the same lockfiles as the Docker build.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const win = process.platform === 'win32'
const rustup = join(homedir(), '.cargo', 'bin', win ? 'cargo.exe' : 'cargo')
const cargo = existsSync(rustup) ? rustup : 'cargo'
function run(folder, bin, args) {
  const result = spawnSync(bin, args, {
    cwd: join(root, folder),
    stdio: 'inherit',
    shell: win && bin === 'npm',
  })
  if (result.error) console.error(result.error.message)
  if (result.status !== 0) process.exit(result.status ?? 1)
}
run('backend',cargo,['--version'])
if (!existsSync(join(root,'frontend','node_modules','.bin',win?'vite.cmd':'vite'))) {
  run('frontend','npm',['ci'])
}
run('frontend','npm',['run','build'])
run('backend',cargo,['run','--locked'])
