import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, isDate, minutesNow, prettyTime, today, weekday } from '../src/lib/dates.ts'

test('dates follow India time', () => {
  const lateUtc = new Date('2026-12-30T20:00:00Z') // 1:30 am on the 31st in India
  assert.equal(today(lateUtc), '2026-12-31')
  assert.equal(minutesNow(lateUtc), 90)
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(weekday('2026-12-27'), 0)
  assert.equal(prettyTime('12:00'), '12:00 pm')
  assert.ok(!isDate('2026-02-30') && !isDate('nonsense') && isDate('2028-02-29'))
})
