import assert from "node:assert/strict";
import test from "node:test";
import {
	ADMIN_SESSION_TTL_SECONDS,
	createAdminSessionToken,
	isAdminSessionTokenValid,
} from "./admin-session";

test("admin sessions accept valid unexpired tokens", () => {
	const now = 1_800_000_000;
	const token = createAdminSessionToken("test-secret", now);

	assert.equal(isAdminSessionTokenValid(token, "test-secret", now), true);
	assert.equal(
		isAdminSessionTokenValid(
			token,
			"test-secret",
			now + ADMIN_SESSION_TTL_SECONDS - 1,
		),
		true,
	);
});

test("admin sessions reject expired, altered, and wrongly signed tokens", () => {
	const now = 1_800_000_000;
	const token = createAdminSessionToken("test-secret", now);

	assert.equal(
		isAdminSessionTokenValid(
			token,
			"test-secret",
			now + ADMIN_SESSION_TTL_SECONDS,
		),
		false,
	);
	assert.equal(isAdminSessionTokenValid(token, "different-secret", now), false);
	assert.equal(
		isAdminSessionTokenValid(`${token}x`, "test-secret", now),
		false,
	);
	assert.equal(
		isAdminSessionTokenValid("not-a-token", "test-secret", now),
		false,
	);
});
