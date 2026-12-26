/** Runs exports in submission order, even after a previous export failed. */
export class SingleFlight {
	private pending: Promise<void> = Promise.resolve();

	run(operation: () => Promise<void>): Promise<void> {
		const pending = this.pending.then(operation, operation);
		this.pending = pending;
		void pending.finally(() => {
			if (this.pending === pending) this.pending = Promise.resolve();
		}).catch(() => undefined);
		return pending;
	}
}
