import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

interface JsonSchema {
  $ref?: string
  type?: string | string[]
  format?: string
  enum?: unknown[]
  const?: unknown
  nullable?: boolean
  properties?: Record<string, JsonSchema>
  required?: string[]
  items?: JsonSchema
  oneOf?: JsonSchema[]
  anyOf?: JsonSchema[]
  allOf?: JsonSchema[]
}

interface OpenApiSpec {
  components?: {
    schemas?: Record<string, JsonSchema>
  }
}

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const specPath = resolve(
  process.argv[2] ??
    process.env.SVE_BACKEND_OPENAPI ??
    resolve(repoRoot, '../sve-backend/openapi.json')
)
const outputPath = resolve(process.argv[3] ?? resolve(repoRoot, 'src/types/api.ts'))

function refName(ref: string): string {
  const prefix = '#/components/schemas/'
  if (!ref.startsWith(prefix)) {
    throw new Error(`Unsupported $ref: ${ref}`)
  }
  return ref.slice(prefix.length)
}

function isNullSchema(schema: JsonSchema): boolean {
  return schema.type === 'null' || schema.const === null
}

function stringLiteral(value: unknown): string {
  if (typeof value !== 'string') {
    return JSON.stringify(value)
  }
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
  return `'${escaped}'`
}

function renderType(schema: JsonSchema, indent: string): string {
  const nullable =
    schema.nullable === true ||
    (Array.isArray(schema.type) && schema.type.includes('null')) ||
    [...(schema.oneOf ?? []), ...(schema.anyOf ?? [])].some(isNullSchema)

  const base = renderBaseType(schema, indent)
  return nullable && base !== 'null' ? `${base} | null` : base
}

function renderBaseType(schema: JsonSchema, indent: string): string {
  if (schema.$ref) {
    return refName(schema.$ref)
  }

  if (schema.const !== undefined) {
    return stringLiteral(schema.const)
  }

  if (schema.enum) {
    return schema.enum.map(stringLiteral).join(' | ')
  }

  if (schema.oneOf || schema.anyOf) {
    const members = (schema.oneOf ?? schema.anyOf ?? []).filter((member) => !isNullSchema(member))
    if (members.length === 1) {
      return renderType(members[0], indent)
    }
    return members.map((member) => renderType(member, indent)).join(' | ')
  }

  if (schema.allOf) {
    return schema.allOf.map((member) => renderType(member, indent)).join(' & ')
  }

  if (Array.isArray(schema.type)) {
    const types = schema.type.filter((type) => type !== 'null')
    if (types.length === 1) {
      return renderType({ ...schema, type: types[0] }, indent)
    }
    return types.map((type) => renderType({ ...schema, type }, indent)).join(' | ')
  }

  switch (schema.type) {
    case 'string':
      return 'string'
    case 'integer':
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'null':
      return 'null'
    case 'array':
      return `Array<${schema.items ? renderType(schema.items, indent) : 'unknown'}>`
    case 'object':
      if (schema.properties) {
        const required = new Set(schema.required ?? [])
        const propertyIndent = `${indent}  `
        const properties = Object.entries(schema.properties).map(([name, property]) => {
          const optional = required.has(name) ? '' : '?'
          return `${propertyIndent}${identifier(name)}${optional}: ${renderType(property, propertyIndent)}`
        })
        if (properties.length === 0) {
          return 'Record<string, unknown>'
        }
        return `{\n${properties.join('\n')}\n${indent}}`
      }
      return 'Record<string, unknown>'
    default:
      if (schema.properties) {
        return renderType({ ...schema, type: 'object' }, indent)
      }
      return 'unknown'
  }
}

function identifier(name: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ? name : JSON.stringify(name)
}

function renderSchema(name: string, schema: JsonSchema): string {
  if (schema.type === 'string' && schema.enum) {
    const members = schema.enum.map(
      (value) => `  ${identifier(String(value))} = ${stringLiteral(value)}`
    )
    return `export enum ${name} {\n${members.join(',\n')}\n}`
  }

  if (schema.type === 'object' || schema.properties) {
    const required = new Set(schema.required ?? [])
    const properties = Object.entries(schema.properties ?? {}).map(([propertyName, property]) => {
      const optional = required.has(propertyName) ? '' : '?'
      return `  ${identifier(propertyName)}${optional}: ${renderType(property, '  ')}`
    })
    return `export interface ${name} {\n${properties.join('\n')}\n}`
  }

  return `export type ${name} = ${renderType(schema, '')}`
}

const rawSpec = readFileSync(specPath, 'utf8')
const spec = JSON.parse(rawSpec) as OpenApiSpec
const schemas = spec.components?.schemas
if (!schemas) {
  throw new Error(`No components.schemas found in ${specPath}`)
}

const header = `// Generated from sve-backend's committed openapi.json by scripts/generateApiTypes.ts.
// Do not edit by hand. Regeneration is manual because CI cannot reach the
// sibling sve-backend checkout:
//
//   bun run generate:types
//
// Run from a checkout where sve-backend sits next to this repository, or pass
// the spec path explicitly: bun scripts/generateApiTypes.ts <path/to/openapi.json>`

const declarations = Object.keys(schemas)
  .sort()
  .map((name) => renderSchema(name, schemas[name]))

mkdirSync(dirname(outputPath), { recursive: true })
writeFileSync(outputPath, `${header}\n\n${declarations.join('\n\n')}\n`)
console.log(`Generated ${outputPath} from ${specPath}`)
