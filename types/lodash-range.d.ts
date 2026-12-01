// Narrow callable surface of the installed standalone lodash.range package.
declare module 'lodash.range' {
    function range(start: number, end?: number, step?: number): number[];
    export = range;
}
