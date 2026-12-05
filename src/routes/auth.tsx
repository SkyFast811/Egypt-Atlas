import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/auth")({
	component: AuthPage,
});

function AuthPage() {
	const navigate = useNavigate();
	const { data: session, isPending } = authClient.useSession();
	const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setIsSubmitting(true);
		try {
			const result =
				mode === "signIn"
					? await authClient.signIn.email({ email, password })
					: await authClient.signUp.email({ name, email, password });

			if (result.error) {
				console.error("Authentication failed.", result.error);
				setError(
					mode === "signIn"
						? "تعذر تسجيل الدخول. تحقق من البريد الإلكتروني وكلمة المرور."
						: "تعذر إنشاء الحساب. تحقق من البيانات وحاول مرة أخرى.",
				);
				return;
			}

			await navigate({ to: "/" });
		} catch (submitError) {
			console.error("Authentication request failed.", submitError);
			setError(
				mode === "signIn"
					? "تعذر تسجيل الدخول. حاول مرة أخرى."
					: "تعذر إنشاء الحساب. حاول مرة أخرى.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isPending) {
		return (
			<p className="text-muted-foreground p-6 text-center">
				جارٍ التحقق من تسجيل الدخول...
			</p>
		);
	}

	if (session?.user) {
		return (
			<Card className="mx-auto mt-10 max-w-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 duration-300">
				<CardHeader>
					<CardTitle>تم تسجيل دخولك</CardTitle>
					<CardDescription>
						رحلاتك وتتبع موقعك جاهزان للاستخدام.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Button asChild>
						<Link to="/">الانتقال إلى الخريطة</Link>
					</Button>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className="mx-auto mt-10 max-w-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 duration-300">
			<CardHeader>
				<CardTitle>
					{mode === "signIn" ? "مرحباً بعودتك" : "إنشاء حسابك"}
				</CardTitle>
				<CardDescription>
					سجّل الدخول لتخطيط رحلاتك وحفظها وتتبعها.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit}>
					{mode === "signUp" && (
						<label
							htmlFor="auth-name"
							className="block space-y-1.5 text-sm font-medium"
						>
							الاسم
							<Input
								id="auth-name"
								autoComplete="name"
								value={name}
								onChange={(event) => setName(event.target.value)}
								required
								maxLength={100}
							/>
						</label>
					)}
					<label
						htmlFor="auth-email"
						className="block space-y-1.5 text-sm font-medium"
					>
						البريد الإلكتروني
						<Input
							id="auth-email"
							type="email"
							autoComplete="email"
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							required
						/>
					</label>
					<label
						htmlFor="auth-password"
						className="block space-y-1.5 text-sm font-medium"
					>
						كلمة المرور
						<Input
							id="auth-password"
							type="password"
							autoComplete={
								mode === "signIn" ? "current-password" : "new-password"
							}
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							required
							minLength={8}
						/>
					</label>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<Button className="w-full" type="submit" disabled={isSubmitting}>
						{isSubmitting
							? "يرجى الانتظار..."
							: mode === "signIn"
								? "تسجيل الدخول"
								: "إنشاء حساب"}
					</Button>
					<p className="text-muted-foreground text-center text-sm">
						{mode === "signUp"
							? "لديك حساب بالفعل؟"
							: "جديد على أطلس مصر؟"}{" "}
						<button
							type="button"
							className="text-foreground underline underline-offset-4"
							onClick={() => {
								setError(null);
								setMode(mode === "signUp" ? "signIn" : "signUp");
							}}
						>
							{mode === "signUp" ? "تسجيل الدخول" : "إنشاء حساب"}
						</button>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
