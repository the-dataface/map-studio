import type { ColumnType, DataRow } from '@/app/(studio)/types'

import { normalizeNumericValue, parseDateInput } from './value-utils'

export type SortDirection = 'asc' | 'desc'

export interface ColumnSort {
  column: string
  direction: SortDirection
}

type SortableColumnType = ColumnType[string]

const isBlank = (value: unknown) => value === null || value === undefined || String(value).trim() === ''

const textCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

const toSortKey = (
  row: DataRow,
  column: string,
  type: SortableColumnType,
  getText?: (row: DataRow) => string
): number | string | null => {
  const value = row[column]
  if (isBlank(value)) return null

  if (type === 'number' || type === 'coordinate') {
    return normalizeNumericValue(value)
  }

  if (type === 'date') {
    const date = parseDateInput(value)
    return date ? date.getTime() : null
  }

  const text = getText ? getText(row) : String(value)
  return isBlank(text) ? null : text.trim()
}

const compareKeys = (a: number | string, b: number | string) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return textCollator.compare(String(a), String(b))
}

/**
 * Returns row indices rather than reordered rows so each row keeps its original number.
 * `getText` lets text-like columns sort by their displayed (formatted) value.
 * Blank and unparseable values sort last in either direction.
 */
export const getSortedRowOrder = (
  rows: DataRow[],
  sort: ColumnSort | null,
  type: SortableColumnType = 'text',
  getText?: (row: DataRow) => string
): number[] => {
  const order = rows.map((_, index) => index)
  if (!sort) return order

  const keys = rows.map((row) => toSortKey(row, sort.column, type, getText))
  const sign = sort.direction === 'asc' ? 1 : -1

  return order.sort((a, b) => {
    const keyA = keys[a]
    const keyB = keys[b]
    if (keyA === null && keyB === null) return a - b
    if (keyA === null) return 1
    if (keyB === null) return -1
    return compareKeys(keyA, keyB) * sign || a - b
  })
}

export const getNextColumnSort = (current: ColumnSort | null, column: string): ColumnSort | null => {
  if (!current || current.column !== column) return { column, direction: 'asc' }
  if (current.direction === 'asc') return { column, direction: 'desc' }
  return null
}
