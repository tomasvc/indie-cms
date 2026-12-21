/**
 * Turns an error from a Supabase auth call into a sentence a person can act on. Supabase's own
 * messages ("Invalid login credentials") are written for developers, so they are never shown as is.
 */
const BY_CODE: Record<string, string> = {
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed: "Confirm your email first. We sent a link when you signed up.",
  user_already_exists: "There's already an account with this email. Sign in instead.",
  email_exists: "There's already an account with this email. Sign in instead.",
  weak_password: "Choose a longer password, with a mix of letters and numbers.",
  same_password: "Choose a password you haven't used here before.",
  over_request_rate_limit: "Too many attempts. Wait a minute and try again.",
  over_email_send_rate_limit: "Too many emails sent. Wait a minute and try again.",
  email_address_invalid: "Enter a valid email address.",
  session_expired: "Your session has expired. Sign in again.",
  session_not_found: "Your session has expired. Sign in again.",
};

const FALLBACK = "Something went wrong. Try again in a moment.";

export function authErrorMessage(error: unknown): string {
  if (typeof error !== "object" || error === null) return FALLBACK;
  const { code, status, name } = error as { code?: unknown; status?: unknown; name?: unknown };

  if (typeof code === "string" && code in BY_CODE) return BY_CODE[code];
  if (status === 429) return BY_CODE.over_request_rate_limit;
  // fetch() rejects with a TypeError when the network is down
  if (name === "TypeError" || name === "AuthRetryableFetchError") {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  return FALLBACK;
}
