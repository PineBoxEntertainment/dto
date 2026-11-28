// Typed JSON transport boundary only. DOM/plugin conversion is milestone 4.
declare module 'jquery' {
    const jquery: { ajax(url: string, options?: import('../ReduxActions/types').ApiParams): PromiseLike<unknown> };
    export default jquery;
}
