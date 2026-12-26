/* eslint obsidianmd/no-nodejs-modules: "off" -- Node's test runner is used only in this test file. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { persistUniqueEventUid, reserveEventUid } from './eventUid.ts';

void test('a second exporter adopts the ID written after both observed an empty property', () => {
	const firstUsed = new Set<string>();
	const first = reserveEventUid(undefined, firstUsed, () => 'uid-first');
	const secondUsed = new Set<string>();
	const second = reserveEventUid(first.uid, secondUsed, () => 'uid-second');

	assert.equal(first.shouldWrite, true);
	assert.equal(second.shouldWrite, false);
	assert.equal(second.uid, first.uid);
});

void test('duplicate IDs are replaced while the first occurrence remains stable', () => {
	const used = new Set<string>();
	assert.equal(reserveEventUid('existing', used, () => 'unused').uid, 'existing');
	const duplicate = reserveEventUid('existing', used, () => 'fresh');
	assert.equal(duplicate.uid, 'fresh');
	assert.equal(duplicate.shouldWrite, true);
});

void test('processFrontMatter integration adopts the first committed UID for the second exporter', async () => {
	const frontmatter: Record<string, unknown> = {};
	let calls = 0;
	const processFrontMatter = async (change: (fm: Record<string, unknown>) => void): Promise<void> => {
		calls++;
		change(frontmatter);
	};
	const first = await persistUniqueEventUid(processFrontMatter, 'iCAL-Event-ID', new Set(), () => 'committed-uid');
	const second = await persistUniqueEventUid(processFrontMatter, 'iCAL-Event-ID', new Set(), () => 'other-uid');

	assert.equal(calls, 2);
	assert.equal(first, 'committed-uid');
	assert.equal(second, first);
	assert.equal(frontmatter['iCAL-Event-ID'], first);
});

void test('processFrontMatter integration replaces a duplicate and persists its new UID', async () => {
	const frontmatter: Record<string, unknown> = { 'iCAL-Event-ID': 'same-id' };
	const used = new Set(['same-id']);
	const uid = await persistUniqueEventUid(async change => { change(frontmatter); }, 'iCAL-Event-ID', used, () => 'new-id');

	assert.equal(uid, 'new-id');
	assert.equal(frontmatter['iCAL-Event-ID'], uid);
});
