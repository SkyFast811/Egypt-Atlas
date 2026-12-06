import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
	deleteCookie,
	getCookie,
	setCookie,
} from "@tanstack/react-start/server";
import {
	createAdminSessionToken,
	isAdminSessionTokenValid,
} from "./admin-session";

const ADMIN_COOKIE_NAME =
	process.env.NODE_ENV === "production"
		? "__Host-egypt-atlas-admin"
		: "egypt-atlas-admin";

const ADMIN_COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "strict",
	path: "/",
} as const;

const MINIMUM_PASSWORD_LENGTH = 16;

type AdminConfig = { password: string; authSecret: string } | null;

function getAdminConfig(): AdminConfig {
	const password = process.env.ADMIN_PASSWORD;
	const authSecret = process.env.BETTER_AUTH_SECRET;
	if (!password || password.length < MINIMUM_PASSWORD_LENGTH || !authSecret) {
		return null;
	}
	return { password, authSecret };
}

function getSessionSigningKey(config: NonNullable<AdminConfig>) {
	const passwordDigest = createHash("sha256")
		.update(config.password)
		.digest("hex");
	return createHmac("sha256", config.authSecret)
		.update(`egypt-atlas-admin-session:${passwordDigest}`)
		.digest("base64url");
}

function passwordsMatch(submitted: string, configured: string) {
	const submittedDigest = createHash("sha256").update(submitted).digest();
	const configuredDigest = createHash("sha256").update(configured).digest();
	return timingSafeEqual(submittedDigest, configuredDigest);
}

export function getAdminStatus() {
	const config = getAdminConfig();
	const token = getCookie(ADMIN_COOKIE_NAME);
	return {
		configured: config !== null,
		authenticated:
			config !== null &&
			isAdminSessionTokenValid(token, getSessionSigningKey(config)),
	};
}

export function requireAdminSession() {
	if (!getAdminStatus().authenticated) {
		throw new Error("Admin authorization required.");
	}
}

export function loginWithAdminPassword(password: string) {
	const config = getAdminConfig();
	if (!config) {
		throw new Error(
			"Configure ADMIN_PASSWORD (at least 16 characters) and BETTER_AUTH_SECRET to enable admin access.",
		);
	}
	if (!passwordsMatch(password, config.password)) {
		throw new Error("Incorrect admin password.");
	}

	setCookie(
		ADMIN_COOKIE_NAME,
		createAdminSessionToken(getSessionSigningKey(config)),
		{
			...ADMIN_COOKIE_OPTIONS,
			maxAge: 60 * 60 * 8,
		},
	);
	return { success: true };
}

export function logoutAdmin() {
	deleteCookie(ADMIN_COOKIE_NAME, ADMIN_COOKIE_OPTIONS);
	return { success: true };
}
