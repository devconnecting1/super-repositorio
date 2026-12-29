/** O editor original media o uso; a Prancheta não coleta nada. */
export function useTelemetry() {
	return { capture: (_event: string, _data?: unknown) => {} };
}
