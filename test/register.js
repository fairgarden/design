/*
 * Lets Node import the components from src/ as they are: TypeScript and JSX
 * compiled on the way in, imports without extensions found, and a CSS Module
 * read as its class names.
 */
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const SUFFIXES = ['.ts', '.tsx', '/index.ts', '/index.tsx']

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL?.includes('/src/')) {
      const base = new URL(specifier, context.parentURL).href
      const url = SUFFIXES.map((suffix) => base + suffix).find((file) => existsSync(fileURLToPath(file)))
      if (url) return { url, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.endsWith('.css')) {
      const source = 'export default new Proxy({}, { get: (_, name) => name })'
      return { format: 'module', source, shortCircuit: true }
    }
    if (/\/src\/.*\.tsx?$/.test(url)) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.React },
      })
      return { format: 'module', source: outputText, shortCircuit: true }
    }
    return next(url, context)
  },
})
