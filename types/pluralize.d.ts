// The installed CommonJS library has no bundled declarations. This is the
// callable surface used by the server's count formatter.
declare module 'pluralize' {
    function pluralize(word: string, count?: number, inclusive?: boolean): string;
    export = pluralize;
}
