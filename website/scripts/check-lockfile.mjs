import { readFileSync } from 'node:fs'

const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))

// Check every platform declared by the locked bundlers, including those absent on this host.
for (const tool of ['rollup', 'esbuild']) {
  const { optionalDependencies } = packages[`node_modules/${tool}`]
  const binaries = Object.entries(optionalDependencies ?? {}).filter(([name]) => name.startsWith(`@${tool}/`))
  if (!binaries.length) throw new Error(`No platform dependencies declared for ${tool}. Check package-lock.json.`)
  for (const [name, version] of binaries) {
    if (packages[`node_modules/${name}`]?.version !== version) {
      throw new Error(`Missing or mismatched ${name}@${version} in package-lock.json. See AGENTS.md for recovery.`)
    }
  }
}
