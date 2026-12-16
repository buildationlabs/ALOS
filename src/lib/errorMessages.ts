export const SERVER_SUPPORT_MESSAGE =
    "We currently have an error on our server. Please reach out to us at support@buildationlabs.com.ng to file a bug report and get help.";

/**
 * Translates raw Supabase, API, or runtime errors into user-friendly plain English.
 * User-fixable issues get clear guidance; backend/developer/database errors are
 * logged to the console and replaced with a clean support message.
 */
export function getFriendlyErrorMessage(
    error: unknown,
    context?: "login" | "signup" | "invite" | "general"
): string {
    const rawMessage =
        typeof error === "string"
            ? error
            : error && typeof error === "object" && "message" in error
              ? String((error as { message?: unknown }).message ?? "")
              : "";

    if (rawMessage) {
        console.error(`[ALOS Error${context ? `:${context}` : ""}]`, error);
    }

    const msg = rawMessage.toLowerCase();

    // Network / connectivity
    if (
        msg.includes("failed to fetch") ||
        msg.includes("networkerror") ||
        msg.includes("network request failed") ||
        msg.includes("fetch failed")
    ) {
        return "We couldn't reach our servers right now. Please check your internet connection and try again.";
    }

    // Rate limiting
    if (
        msg.includes("too many requests") ||
        msg.includes("rate limit") ||
        msg.includes("over_email_send_rate_limit") ||
        msg.includes("for security purposes, you can only request this after")
    ) {
        return "You've made too many attempts in a short time. Please wait a minute and try again.";
    }

    // Auth: wrong email or password
    if (
        msg.includes("invalid login credentials") ||
        msg.includes("invalid_credentials") ||
        msg.includes("invalid email or password")
    ) {
        return "The email or password you entered doesn't match our records. Please double-check and try again.";
    }

    // Auth: unconfirmed email
    if (msg.includes("email not confirmed")) {
        return "Please confirm your email address using the link we sent to your inbox before signing in.";
    }

    // Auth: duplicate account
    if (
        msg.includes("user already registered") ||
        msg.includes("already been registered") ||
        msg.includes("email already exists")
    ) {
        return "An account with this email already exists. Please sign in instead.";
    }

    // Auth: email / password validation
    if (msg.includes("unable to validate email") || msg.includes("invalid email")) {
        return "Please enter a valid email address.";
    }
    if (msg.includes("password should be at least") || msg.includes("weak_password")) {
        return "Your password must be at least 6 characters long.";
    }
    if (msg.includes("same_password") || msg.includes("new password should be different")) {
        return "Please choose a different password from your current one.";
    }

    // Invites
    if (context === "invite" && (msg.includes("invalid") || msg.includes("expired"))) {
        return "This invitation link is invalid or has expired. Please ask your firm administrator for a new invite.";
    }

    // Everything else (RLS, SQL, schema, missing env/keys, unexpected 500s) is a backend/developer issue
    return SERVER_SUPPORT_MESSAGE;
}
