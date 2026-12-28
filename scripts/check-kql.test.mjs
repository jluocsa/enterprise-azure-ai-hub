// Compile-checks every published KQL query (kit files and fenced blocks) against the Azure Monitor schema
// it reads, using Microsoft's Kusto parser. It checks syntax, columns and types; it does not run data.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
require('@kusto/language-service-next/bridge.js')
require('@kusto/language-service-next/Kusto.Language.Bridge.js')
const { GlobalState, KustoCode, Symbols } = globalThis.Kusto.Language

const appDependencies = Symbols.TableSymbol.From(
  '(TimeGenerated: datetime, Id: string, Target: string, DependencyType: string, Name: string, Data: string, ' +
    'Success: bool, ResultCode: string, DurationMs: real, Properties: dynamic, Measurements: dynamic, ' +
    'OperationName: string, OperationId: string, ParentId: string, AppRoleName: string, ItemCount: int, Type: string)'
).WithName('AppDependencies')
const globals = GlobalState.Default.WithDatabase(new Symbols.DatabaseSymbol.$ctor1('workspace', [appDependencies]))

function diagnostics(query) {
  const found = KustoCode.ParseAndAnalyze(query, globals).GetDiagnostics()
  return Array.from({ length: found.Count }, (_, i) => {
    const d = found.getItem(i)
    return `line ${query.slice(0, d.Start).split('\n').length}: ${d.Code} ${d.Message}`
  })
}

const docs = fileURLToPath(new URL('../docs/', import.meta.url))
const queries = []
for (const entry of readdirSync(docs, { recursive: true, withFileTypes: true })) {
  const path = join(entry.parentPath, entry.name)
  if (!entry.isFile() || /[\\/]\.vitepress[\\/](dist|cache)[\\/]/.test(path)) continue
  if (/\.(kql|csl)$/.test(entry.name)) {
    queries.push([relative(docs, path), readFileSync(path, 'utf8')])
  } else if (entry.name.endsWith('.md')) {
    const blocks = readFileSync(path, 'utf8').matchAll(/^```(?:kql|kusto)[^\n]*\n([\s\S]*?)^```/gm)
    for (const [i, block] of [...blocks].entries()) queries.push([`${relative(docs, path)} block ${i + 1}`, block[1]])
  }
}

test('the release gates and documentation queries are found', () => {
  assert.ok(queries.filter(([name]) => name.endsWith('.kql')).length >= 3)
  assert.ok(queries.some(([name]) => name.includes(' block ')))
})

for (const [name, query] of queries) {
  test(`KQL compiles: ${name}`, () => assert.deepEqual(diagnostics(query), []))
  // In workspace-based Application Insights, `Type` is the table name, so filtering on it matches nothing
  test(`KQL does not filter on the Type column: ${name}`, () => assert.doesNotMatch(query, /\bType\s*(==|in\s*\()/))
}

test('the checker rejects the type error that previously shipped', () => {
  const broken = 'AppDependencies | extend cd = parse_json(Properties) | extend x = tolong(coalesce(cd["a"], 0))'
  assert.match(diagnostics(broken).join('\n'), /dynamic/)
})
