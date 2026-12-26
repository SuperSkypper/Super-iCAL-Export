/* eslint obsidianmd/no-nodejs-modules: "off" -- Node's test runner is used only in this test file. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { SingleFlight } from './singleFlight.ts';

void test('serializes overlapping exports and permits a later export', async () => {
	const flight = new SingleFlight();
	let finish!: () => void;
	let calls = 0;
	const firstOperation = () => {
		calls++;
		return new Promise<void>(resolve => { finish = resolve; });
	};

	const first = flight.run(firstOperation);
	const second = flight.run(async () => { calls++; });
	await Promise.resolve();
	assert.equal(calls, 1);
	finish();
	await Promise.all([first, second]);
	assert.equal(calls, 2);

	await flight.run(async () => { calls++; });
	assert.equal(calls, 3);
});
