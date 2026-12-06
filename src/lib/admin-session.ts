import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

export function createAdminSessionToken(
	secret: string,
	nowSeconds = Math.floor(Date.now() / 1000),
) {
	const expiresAt = nowSeconds + ADMIN_SESSION_TTL_SECONDS;
	const nonce = randomBytes(18).toString("base64url");
	const payload = `${expiresAt}.${nonce}`;
	const signature = createHmac("sha256", secret)
		.update(`egypt-atlas-admin-v1:${payload}`)
		.digest("base64url");

	return `${payload}.${signature}`;
}

export function isAdminSessionTokenValid(
	token: string | null | undefined,
	secret: string,
	nowSeconds = Math.floor(Date.now() / 1000),
) {
	if (!token) return false;
	const [expiresAtText, nonce, signatureText, ...extra] = token.split(".");
	if (
		extra.length > 0 ||
		!expiresAtText ||
		!nonce ||
		!signatureText ||
		!/^[A-Za-z0-9_-]+$/.test(nonce)
	) {
		return false;
	}

	const expiresAt = Number(expiresAtText);
	if (
		!Number.isSafeInteger(expiresAt) ||
		expiresAt <= nowSeconds ||
		expiresAt > nowSeconds + ADMIN_SESSION_TTL_SECONDS
	) {
		return false;
	}

	const payload = `${expiresAtText}.${nonce}`;
	const expected = createHmac("sha256", secret)
		.update(`egypt-atlas-admin-v1:${payload}`)
		.digest();
	const provided = Buffer.from(signatureText, "base64url");
	return (
		provided.length === expected.length && timingSafeEqual(provided, expected)
	);
}
