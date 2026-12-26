export interface ReservedEventUid {
	uid: string;
	shouldWrite: boolean;
}

/** Rechecks the ID at write time so concurrent exporters can adopt a winner. */
export function reserveEventUid(
	frontmatterValue: unknown,
	usedIds: Set<string>,
	createId: () => string,
): ReservedEventUid {
	const current = typeof frontmatterValue === 'string' ? frontmatterValue.trim() : '';
	if (current && !usedIds.has(current)) {
		usedIds.add(current);
		return { uid: current, shouldWrite: false };
	}

	let uid = createId();
	while (usedIds.has(uid)) uid = createId();
	usedIds.add(uid);
	return { uid, shouldWrite: true };
}

export type FrontmatterProcessor = (
	change: (frontmatter: Record<string, unknown>) => void,
) => Promise<void>;

export async function persistUniqueEventUid(
	processFrontmatter: FrontmatterProcessor,
	propertyKey: string,
	usedIds: Set<string>,
	createId: () => string,
): Promise<string> {
	let uid = '';
	await processFrontmatter((frontmatter) => {
		const reserved = reserveEventUid(frontmatter[propertyKey], usedIds, createId);
		uid = reserved.uid;
		if (reserved.shouldWrite) frontmatter[propertyKey] = uid;
	});
	return uid;
}
