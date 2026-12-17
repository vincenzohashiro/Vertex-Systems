// Checked in the browser so people get an answer straight away. The real
// minimum is enforced by Supabase: set it to the same 10 characters under
// Authentication > Sign In / Providers > Email > Minimum password length.
export const MIN_PASSWORD_LENGTH = 10

// bcrypt, which Supabase uses, ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72

const common = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', '1234567890', '12345678910', '0123456789',
  'qwertyuiop', 'qwerty1234', 'qwerty123456', '1q2w3e4r5t', 'iloveyou12', 'abcdefghij', 'abcd123456',
  'welcome123', 'letmein123', 'admin12345', 'administrator', 'changeme123', 'vertexsystems', 'vertex12345',
  'vertex2026', 'philippines', 'iloveyou123', 'aaaaaaaaaa', '1111111111', 'asdfghjkl1', 'zxcvbnm123',
])

/** Returns what is wrong with a new password, or null when it is acceptable. */
export function passwordProblem(password: string, email = '', name = ''): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return 'Use at most 72 characters.'
  const lower = password.toLowerCase()
  if (common.has(lower) || /^(.)\1+$/.test(password)) return 'That password is too easy to guess. Pick another.'
  const personal = [email.split('@')[0], ...name.split(/\s+/)].map((part) => part.toLowerCase()).filter((part) => part.length >= 4)
  if (personal.some((part) => lower.includes(part))) return "Don't use your name or email in your password."
  return null
}
