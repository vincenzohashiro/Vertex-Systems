/** Turns Supabase / network errors into something an employee can act on. */
export function errorMessage(error: unknown): string {
  const message =
    typeof error === 'object' && error && 'message' in error ? String(error.message) : typeof error === 'string' ? error : ''
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return "Can't reach the CRM server. Check your internet connection. If that's fine, tell your admin the database is offline."
  }
  if (/(business_needs|recommended_services|research_sources|research_notes|added_by)/i.test(message)) {
    return 'The database needs an update before leads can be saved: ask your admin to run 0006_lead_research.sql.'
  }
  if (/'currency' column|customers_currency|column "currency"/i.test(message)) {
    return 'The database needs an update before customers can be saved: ask your admin to run 0006_lead_research.sql.'
  }
  if (/^Already a lead:/.test(message)) return message
  if (/row-level security/i.test(message)) return "You don't have permission to do that."
  if (/invoices_number_unique/i.test(message)) return 'An invoice with that number is already in the CRM.'
  if (/invoices_due_after_issue/i.test(message)) return 'The due date can’t be before the day the invoice was sent.'
  if (/time_entries_order/i.test(message)) return 'The end time must be after the start time.'
  if (/time_entries_one_running/i.test(message)) return 'That person already has a timer running.'
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(message)) return 'Confirm your email first, using the link we sent you.'
  if (/email rate limit/i.test(message)) return 'Too many emails were sent recently. Try again in an hour, or ask your admin.'
  if (/should be different from the old password/i.test(message)) return 'Choose a password you are not using now.'
  if (/weak|pwned|leaked/i.test(message)) return 'That password is known from data breaches or is too weak. Pick another.'
  if (/signups not allowed/i.test(message)) return 'New accounts are turned off. Ask your admin to create one for you.'
  return message || 'Something went wrong. Please try again.'
}
