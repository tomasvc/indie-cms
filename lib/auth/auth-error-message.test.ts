import assert from "node:assert/strict";
import { authErrorMessage } from "./auth-error-message.ts";

assert.equal(authErrorMessage({ code: "invalid_credentials", status: 400 }), "That email and password don't match.");
assert.equal(authErrorMessage({ code: "user_already_exists" }), "There's already an account with this email. Sign in instead.");
assert.equal(authErrorMessage({ code: "something_new", status: 429 }), "Too many attempts. Wait a minute and try again.");
assert.equal(authErrorMessage(new TypeError("Failed to fetch")), "Couldn't reach the server. Check your connection and try again.");
// Unknown errors never leak their raw message
assert.equal(authErrorMessage(new Error("Database error saving new user")), "Something went wrong. Try again in a moment.");
assert.equal(authErrorMessage(null), "Something went wrong. Try again in a moment.");
assert.equal(authErrorMessage("oops"), "Something went wrong. Try again in a moment.");
