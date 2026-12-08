import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Link,
	Scripts,
	useLocation,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import {
	AnimatePresence,
	MotionConfig,
	motion,
	stagger,
	useAnimate,
	useReducedMotion,
} from "framer-motion";
import { Compass, MapPinned, ShieldCheck } from "lucide-react";
import { useLayoutEffect } from "react";
import BetterAuthHeader from "../integrations/better-auth/header-user";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{ title: "أطلس مصر" },
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	shellComponent: RootDocument,
});

function StaggeredPage({ children }: { children: React.ReactNode }) {
	const [scope, animate] = useAnimate();
	const prefersReducedMotion = useReducedMotion();

	useLayoutEffect(() => {
		const items = scope.current?.querySelectorAll(":scope > * > *");
		if (!items?.length) return;

		void animate(
			Array.from(items),
			{ opacity: [0, 1], y: [28, 0], scale: [0.97, 1] },
			{
				duration: prefersReducedMotion ? 0.28 : 0.58,
				delay: stagger(prefersReducedMotion ? 0.14 : 0.24),
				ease: "easeOut",
			},
		);
	}, [animate, prefersReducedMotion, scope.current?.querySelectorAll]);

	return (
		<div ref={scope} className="page-stagger">
			{children}
		</div>
	);
}

function RootDocument({ children }: { children: React.ReactNode }) {
	const location = useLocation();
	const prefersReducedMotion = useReducedMotion();

	return (
		<html lang="ar" dir="rtl" className="dark min-h-full min-w-full">
			<head>
				<HeadContent />
			</head>
			<body className="dark:bg-neutral-900 min-h-full min-w-full dark:text-white">
				<MotionConfig reducedMotion="user">
					<div className="mx-auto max-w-screen-2xl px-3 pb-8 pt-3 sm:px-5">
						<header className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
							<Link to="/" className="flex items-center gap-2 font-semibold">
								<MapPinned className="size-5 text-amber-400" />
								<span>أطلس مصر</span>
							</Link>
							<div className="flex items-center gap-2">
								<nav
									aria-label="التنقل الرئيسي"
									className="flex items-center gap-1"
								>
									<Link
										to="/"
										activeOptions={{ exact: true }}
										activeProps={{ className: "bg-white/10 text-white" }}
										className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white"
									>
										<MapPinned className="size-4" /> الخريطة
									</Link>
									<Link
										to="/places"
										activeOptions={{ exact: false }}
										activeProps={{ className: "bg-white/10 text-white" }}
										className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white"
									>
										<Compass className="size-4" /> الأماكن
									</Link>
									<Link
										to="/admin"
										activeOptions={{ exact: false }}
										activeProps={{ className: "bg-white/10 text-white" }}
										className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white"
									>
										<ShieldCheck className="size-4" /> الإدارة
									</Link>
								</nav>
								<BetterAuthHeader />
							</div>
						</header>
						<main>
							<AnimatePresence mode="wait">
								<motion.div
									key={location.pathname}
									initial={false}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									transition={{
										duration: prefersReducedMotion ? 0.12 : 0.25,
										ease: "easeOut",
									}}
								>
									<StaggeredPage>{children}</StaggeredPage>
								</motion.div>
							</AnimatePresence>
						</main>
					</div>

					<TanStackDevtools
						config={{
							position: "bottom-right",
						}}
						plugins={[
							{
								name: "Tanstack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
							TanStackQueryDevtools,
						]}
					/>
				</MotionConfig>
				<Scripts />
			</body>
		</html>
	);
}
