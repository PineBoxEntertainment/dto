// Narrow declarations for the Raven 1.x APIs used by this server. Verified
// against node_modules/raven/lib/client.js; no blanket module escape hatch.
declare module 'raven' {
    import type { RequestHandler, ErrorRequestHandler } from 'express';
    interface Client {
        config(dsn?: string, options?: { release?: string; environment?: string }): Client;
        install(): Client;
        requestHandler(): RequestHandler;
        errorHandler(): ErrorRequestHandler;
        captureException(error: unknown, options?: { extra?: unknown }): string;
    }
    const client: Client;
    export = client;
}
