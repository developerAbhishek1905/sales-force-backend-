import { ApiError } from './ApiError.js'

// Excel import: files name a parent record ("Punjab") instead of knowing its id.

export const equalsName = (name: string) => ({ equals: name.trim(), mode: 'insensitive' as const })
const hasText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

export interface ParentRule {
  /** Column holding the parent's name, e.g. 'countryName'. It is replaced by `idKey`. */
  nameKey: string
  /** Field the schema expects, e.g. 'countryId'. */
  idKey: string
  /** Shown in errors, e.g. 'Country'. */
  label: string
  delegate: () => any
  /** Always applied when searching (e.g. { deletedAt: null } for soft-deleted tables). */
  where?: Record<string, unknown>
  /** Optional second column that narrows the search when two parents share a name. */
  scopeKey?: string
  scopeFilter?: (scopeValue: string) => Record<string, unknown>
  /** Leave the scope column in the row (another rule needs it too). */
  keepScope?: boolean
  /** Column name to suggest when the name is ambiguous. */
  hint: string
}

/** The one parent called `name` (case-insensitive); explains the problem otherwise. */
async function findParent(rule: ParentRule, name: string, scope: Record<string, unknown>): Promise<number> {
  const matches = await rule.delegate().findMany({
    where: { name: equalsName(name), ...rule.where, ...scope }, select: { id: true }, take: 2,
  })
  if (matches.length === 0) throw ApiError.badRequest(`${rule.label} "${name.trim()}" not found`)
  if (matches.length > 1) throw ApiError.badRequest(`More than one ${rule.label} is named "${name.trim()}". Fill in the ${rule.hint} column to pick one`)
  return matches[0].id
}

async function resolveOne(rule: ParentRule, row: Record<string, unknown>) {
  const { [rule.nameKey]: name, ...rest } = row
  const scopeValue = rule.scopeKey ? rest[rule.scopeKey] : undefined
  if (rule.scopeKey && !rule.keepScope) delete rest[rule.scopeKey]
  if (!hasText(name)) return rest
  const scope = rule.scopeFilter && hasText(scopeValue) ? rule.scopeFilter(scopeValue) : {}
  return { ...rest, [rule.idKey]: await findParent(rule, name, scope) }
}

/** mapImportRow for createCrudModule: replaces each `<parent>Name` column by the parent's id. */
export const resolveParents = (...rules: ParentRule[]) => async (row: Record<string, unknown>) => {
  let current = row
  for (const rule of rules) current = await resolveOne(rule, current)
  return current
}

const nameOf = (value: string) => {
  const [firstName, ...rest] = value.trim().split(/\s+/)
  return { firstName: { equals: firstName, mode: 'insensitive' as const }, ...(rest.length && { lastName: { equals: rest.join(' '), mode: 'insensitive' as const } }) }
}

/** Import: finds the employee by `employeeCode` (or full `employeeName`) and sets `userId`. Leaves the row alone when none is given. */
export function withEmployee(find: (where: Record<string, unknown>) => Promise<{ id: number } | null>) {
  return async (row: Record<string, unknown>) => {
    const { employeeName, ...rest } = row as Record<string, any>
    if (rest.userId) return rest
    const code = typeof rest.employeeCode === 'string' ? rest.employeeCode.trim() : rest.employeeCode ? String(rest.employeeCode) : ''
    const name = typeof employeeName === 'string' ? employeeName.trim() : ''
    if (!code && !name) return rest
    const user = await find(code ? { employeeCode: code } : nameOf(name))
    if (!user) throw ApiError.badRequest(`Employee "${code || name}" not found`)
    return { ...rest, userId: user.id }
  }
}
