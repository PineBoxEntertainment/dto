declare module 'lodash' {
    function cloneDeep<T>(value: T): T;
    function isArray(value: unknown): value is unknown[];
    function filter<T>(values: T[], predicate: (value: T) => unknown): T[];
    function orderBy<T>(values: T[], property: keyof T, direction: 'asc' | 'desc'): T[];
    function intersectionWith<T, U>(left: T[], right: U[], comparator: (left: T, right: U) => boolean): T[];
    function intersectionBy<T>(left: T[], right: Partial<T>[], property: keyof T): T[];
    function take<T>(values: T[], count: number): T[];
}
