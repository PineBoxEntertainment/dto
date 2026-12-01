// Browser-only adapter for the installed Socket.IO client. Its upstream
// transport declarations also reference Node globals; keep those out of the app.
declare module 'socket.io-client' {
    const io: { connect(url: string, options: import('../contracts/transport').ConnectionOptions): import('../contracts/transport').ManagedSocket };
    export default io;
}
