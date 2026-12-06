export function ArabicPlaceName({
	name,
	arabicName,
}: {
	name: string;
	arabicName?: string | null;
}) {
	const displayedName = arabicName?.trim() || name;
	const isArabicName = /[\u0600-\u06ff]/u.test(displayedName);

	return (
		<span className="inline-flex flex-col leading-tight" dir="auto">
			<span
				lang={isArabicName ? "ar" : undefined}
				dir={isArabicName ? "rtl" : "auto"}
				className="font-medium"
			>
				{displayedName}
			</span>
		</span>
	);
}
