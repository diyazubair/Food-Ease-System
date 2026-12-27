// Rows have already passed Supabase access policies. Use one clock per render.
export function matchesPickup(row, windowFilter, now) {
  if (!(Date.parse(row.collection_end) > now)) return false
  if (!windowFilter) return true
  const start = Date.parse(row.collection_start)
  return windowFilter === 'now' ? start <= now : start > now
}
