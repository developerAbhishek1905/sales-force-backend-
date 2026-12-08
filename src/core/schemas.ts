import { z } from 'zod'

export const statusSchema = z.enum(['ACTIVE', 'PENDING', 'INACTIVE'])
export const requiredText = z.string().trim().min(1, 'This field is required')

// Optional text from a form: "" becomes null, so saving a blank value clears the field on edit
// (and stores NULL on create). A field that is not sent at all stays untouched on PATCH.
const blankToNull = (v: string) => (v === '' ? null : v)
export const optionalText = z.string().trim().transform(blankToNull).optional()
export const optionalCode = (max: number) =>
  z.string().trim().max(max).transform((v) => blankToNull(v)?.toUpperCase() ?? null).optional()

// Optional date from <input type="date"> ("YYYY-MM-DD" or ""), becomes a Date or null.
export const optionalDate = z
  .string().trim()
  .transform((v) => (v === '' ? null : new Date(v)))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), 'Invalid date')
  .optional()

// Number for a column that has a default (e.g. a balance): "" means "not provided".
export const optionalNumber = z
  .union([z.number(), z.string()])
  .transform((v) => (v === '' ? undefined : Number(v)))
  .refine((n) => n === undefined || Number.isFinite(n), 'Must be a number')
  .optional()

// Number for a nullable column (e.g. latitude): "" / null clears it.
export const nullableNumber = z
  .union([z.number(), z.string(), z.null()])
  .transform((v) => (v === '' || v === null ? null : Number(v)))
  .refine((n) => n === null || Number.isFinite(n), 'Must be a number')
  .optional()

// Whole number that fits the database's 4-byte integer column (a bigger one would crash the insert with a 500).
export const INT_MAX = 2_147_483_647
export const nullableInt = nullableNumber
  .refine((n) => n === null || n === undefined || Number.isInteger(n), 'Must be a whole number')
  .refine((n) => n === null || n === undefined || Math.abs(n) <= INT_MAX, 'Number is too large')

// Required parent record chosen from a dropdown (sent as an id).
export const parentId = (label: string) =>
  z.coerce.number({ error: `${label} is required` }).int().positive(`${label} is required`)
