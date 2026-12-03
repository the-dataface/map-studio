import { describe, expect, it } from 'vitest'

import { getNextColumnSort, getSortedRowOrder } from '../sort-rows'

const rows = [
  { name: 'beta', population: '1,200', updated: '2024-02-15', lat: 40.7 },
  { name: 'Alpha', population: '850', updated: '2023-12-01', lat: -33.9 },
  { name: 'gamma', population: '', updated: 'not a date', lat: '' },
  { name: 'Delta', population: '2.5K', updated: '2024-01-01', lat: 51.5 },
  { name: '', population: '$90', updated: '', lat: 0 },
]

const names = (order: number[], column = 'name') => order.map((index) => rows[index][column as keyof (typeof rows)[number]])

describe('getSortedRowOrder', () => {
  it('keeps source order when no sort is active', () => {
    expect(getSortedRowOrder(rows, null, 'text')).toEqual([0, 1, 2, 3, 4])
  })

  it('sorts formatted numbers by value, not as strings', () => {
    const asc = getSortedRowOrder(rows, { column: 'population', direction: 'asc' }, 'number')
    expect(names(asc, 'population')).toEqual(['$90', '850', '1,200', '2.5K', ''])

    const desc = getSortedRowOrder(rows, { column: 'population', direction: 'desc' }, 'number')
    expect(names(desc, 'population')).toEqual(['2.5K', '1,200', '850', '$90', ''])
  })

  it('sorts text case-insensitively with blanks last in both directions', () => {
    expect(names(getSortedRowOrder(rows, { column: 'name', direction: 'asc' }, 'text'))).toEqual([
      'Alpha',
      'beta',
      'Delta',
      'gamma',
      '',
    ])
    expect(names(getSortedRowOrder(rows, { column: 'name', direction: 'desc' }, 'state'))).toEqual([
      'gamma',
      'Delta',
      'beta',
      'Alpha',
      '',
    ])
  })

  it('compares digits inside text numerically', () => {
    const districts = [{ d: 'District 10' }, { d: 'District 2' }, { d: 'District 1' }]
    expect(getSortedRowOrder(districts, { column: 'd', direction: 'asc' }, 'text')).toEqual([2, 1, 0])
  })

  it('sorts dates chronologically and puts unparseable dates last', () => {
    const asc = getSortedRowOrder(rows, { column: 'updated', direction: 'asc' }, 'date')
    expect(names(asc, 'updated')).toEqual(['2023-12-01', '2024-01-01', '2024-02-15', 'not a date', ''])
  })

  it('sorts coordinates numerically, keeping zero as a real value', () => {
    const asc = getSortedRowOrder(rows, { column: 'lat', direction: 'asc' }, 'coordinate')
    expect(names(asc, 'lat')).toEqual([-33.9, 0, 40.7, 51.5, ''])
  })

  it('sorts text-like columns by their displayed value when given one', () => {
    const states = [{ state: 'AK' }, { state: 'AL' }, { state: '' }]
    const fullName = (row: Record<string, unknown>) => ({ AK: 'Alaska', AL: 'Alabama' })[String(row.state)] ?? ''
    expect(getSortedRowOrder(states, { column: 'state', direction: 'asc' }, 'state')).toEqual([0, 1, 2])
    expect(getSortedRowOrder(states, { column: 'state', direction: 'asc' }, 'state', fullName)).toEqual([1, 0, 2])
  })

  it('ignores displayed values for numeric columns', () => {
    const compact = (row: Record<string, unknown>) => `${row.population} people`
    const asc = getSortedRowOrder(rows, { column: 'population', direction: 'asc' }, 'number', compact)
    expect(names(asc, 'population')).toEqual(['$90', '850', '1,200', '2.5K', ''])
  })

  it('keeps ties in source order', () => {
    const tied = [{ v: '1' }, { v: '0' }, { v: '1' }, { v: '0' }]
    expect(getSortedRowOrder(tied, { column: 'v', direction: 'desc' }, 'number')).toEqual([0, 2, 1, 3])
  })

  it('leaves rows untouched and handles a column that is missing or empty', () => {
    const snapshot = JSON.parse(JSON.stringify(rows))
    expect(getSortedRowOrder(rows, { column: 'missing', direction: 'asc' }, 'number')).toEqual([0, 1, 2, 3, 4])
    expect(getSortedRowOrder([], { column: 'name', direction: 'asc' }, 'text')).toEqual([])
    expect(rows).toEqual(snapshot)
  })
})

describe('getNextColumnSort', () => {
  it('cycles a column through ascending, descending, then unsorted', () => {
    const asc = getNextColumnSort(null, 'name')
    expect(asc).toEqual({ column: 'name', direction: 'asc' })
    const desc = getNextColumnSort(asc, 'name')
    expect(desc).toEqual({ column: 'name', direction: 'desc' })
    expect(getNextColumnSort(desc, 'name')).toBeNull()
  })

  it('starts ascending when switching to a different column', () => {
    expect(getNextColumnSort({ column: 'name', direction: 'desc' }, 'population')).toEqual({
      column: 'population',
      direction: 'asc',
    })
  })
})
