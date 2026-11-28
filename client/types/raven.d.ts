declare module 'raven-js' {
    export interface RavenClient {
        captureException(error: unknown, options?: { extra: unknown }): void;
        lastEventId(): string | undefined;
        showReportDialog(): void;
        setDataCallback(callback: (data: Record<string, unknown>, original?: (data: Record<string, unknown>) => Record<string, unknown>) => Record<string, unknown>): void;
        captureBreadcrumb(data: { category: string; message: string; data?: unknown }): void;
    }
    const raven: RavenClient;
    export default raven;
}
declare module 'raven-for-redux' {
    export default function createRavenMiddleware(raven: import('raven-js').RavenClient,
        options: { stateTransformer: (state: import('../reducers').RootState) => unknown }): import('redux').Middleware<unknown, import('../reducers').RootState>;
}
