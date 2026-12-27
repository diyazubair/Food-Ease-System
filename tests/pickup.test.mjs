import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesPickup, orderPickups } from '../src/pickup.js'

const now = Date.parse('2026-12-27T10:00:00Z')
const current = {collection_start:'2026-12-27T15:00:00+05:00', collection_end:'2026-12-27T11:00:00Z'}
const future = {...current, collection_start:'2026-12-27T10:15:00Z'}

test('pickup includes the start instant and excludes the deadline', () => {
  assert.ok(matchesPickup(current,'now',now))
  assert.ok(!matchesPickup(current,'later',now))
  for (const option of ['', 'now', 'later']) {
    assert.ok(!matchesPickup(current,option,Date.parse(current.collection_end)))
  }
})
test('future pickups appear under later and all', () => {
  assert.ok(matchesPickup(future,'later',now))
  assert.ok(matchesPickup(future,'',now))
  assert.ok(!matchesPickup(future,'now',now))
})

test('earliest deadline first, stable ties and original newest order on reset', () => {
  const urgent = {...current, collection_end:'2026-12-27T10:20:00Z'}
  const rows = [current, future, urgent]
  assert.deepEqual(orderPickups(rows,'deadline'),[urgent,current,future])
  assert.deepEqual(orderPickups(rows,''),[current,future,urgent])
})
