/** Turns Supabase / network errors into something an employee can act on. */
export function errorMessage(error: unknown): string {
  const message =
    typeof error === 'object' && error && 'message' in error ? String(error.message) : typeof error === 'string' ? error : ''
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return "Can't reach the CRM server. Check your internet connection. If that's fine, tell your admin the database is offline."
  }
  if (/row-level security/i.test(message)) return "You don't have permission to do that."
  if (/time_entries_order/i.test(message)) return 'The end time must be after the start time.'
  if (/time_entries_one_running/i.test(message)) return 'That person already has a timer running.'
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(message)) return 'Confirm your email first, using the link we sent you.'
  if (/signups not allowed/i.test(message)) return 'New accounts are turned off. Ask your admin to create one for you.'
  return message || 'Something went wrong. Please try again.'
}
