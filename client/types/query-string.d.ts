declare module 'query-string' {
    const query: { parse(search: string): Record<string, string | string[] | null> };
    export default query;
}
