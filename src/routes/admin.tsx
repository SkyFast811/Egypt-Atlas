import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { type FormEvent, useState } from "react";
import AdminDashboard from "#/components/custom/AdminDashboard";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import {
	getAdminAccess,
	loginAdmin,
	logoutAdminFn,
} from "#/lib/admin.functions";

export const Route = createFileRoute("/admin")({
	loader: () => getAdminAccess(),
	component: AdminPage,
});

function getErrorMessage(error: unknown) {
	return error instanceof Error ? error.message : "تعذر إكمال العملية.";
}

function AdminPage() {
	const status = Route.useLoaderData();
	const router = useRouter();
	const queryClient = useQueryClient();
	const loginFn = useServerFn(loginAdmin);
	const logoutFn = useServerFn(logoutAdminFn);
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError("");
		setIsSubmitting(true);
		try {
			await loginFn({ data: { password } });
			setPassword("");
			await router.invalidate();
		} catch (loginError) {
			setError(getErrorMessage(loginError));
		} finally {
			setIsSubmitting(false);
		}
	};

	const logout = async () => {
		setError("");
		try {
			await logoutFn();
			queryClient.removeQueries({ queryKey: ["admin-data"] });
			queryClient.removeQueries({ queryKey: ["admin-places"] });
			await router.invalidate();
		} catch (logoutError) {
			setError(getErrorMessage(logoutError));
		}
	};

	if (!status.configured) {
		return (
			<Card className="mx-auto mt-10 max-w-lg" dir="rtl">
				<CardHeader>
					<CardTitle>الإدارة غير مفعّلة</CardTitle>
					<CardDescription>
						اضبط ADMIN_PASSWORD بطول 16 حرفاً على الأقل وBETTER_AUTH_SECRET في
						إعدادات البيئة، ثم أعد تشغيل التطبيق.
					</CardDescription>
				</CardHeader>
			</Card>
		);
	}

	if (status.authenticated) {
		return (
			<div className="space-y-3">
				{error && (
					<p role="alert" className="text-destructive text-sm" dir="rtl">
						{error}
					</p>
				)}
				<AdminDashboard onLogout={logout} />
			</div>
		);
	}

	return (
		<Card className="mx-auto mt-10 max-w-md" dir="rtl">
			<CardHeader>
				<CardTitle>دخول الإدارة</CardTitle>
				<CardDescription>أدخل كلمة مرور الإدارة للمتابعة.</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={submitLogin}>
					<label htmlFor="admin-password" className="block space-y-1.5 text-sm">
						كلمة مرور الإدارة
						<Input
							id="admin-password"
							type="password"
							autoComplete="current-password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							required
							maxLength={256}
						/>
					</label>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<Button className="w-full" type="submit" disabled={isSubmitting}>
						{isSubmitting ? "جارٍ التحقق..." : "دخول"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
