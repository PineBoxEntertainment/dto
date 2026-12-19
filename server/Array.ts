type NestedArray<T> = readonly (T | NestedArray<T>)[];
type SortKey = string | number | bigint | boolean | Date;

function isArray<T>(value: T | NestedArray<T>): value is NestedArray<T> {
    return Array.isArray(value);
}

function flatten<T>(array: NestedArray<T>): T[] {
    return array.reduce<T[]>((result, element) => {
        if(isArray(element)) {
            return result.concat(flatten(element));
        }

        return result.concat(element);
    }, []);
}

function flatMap<T, R>(array: readonly T[], mapFunc: (value: T, index: number, array: readonly T[]) => R | NestedArray<R>): R[] {
    return flatten<R>(array.map(mapFunc));
}

function partition<T>(array: readonly T[], filterFunc: (value: T) => boolean): [T[], T[]] {
    const matches: T[] = [];
    const remaining: T[] = [];

    for(const item of array) {
        if(filterFunc(item)) {
            matches.push(item);
        } else {
            remaining.push(item);
        }
    }

    return [matches, remaining];
}

function sortByComparison<T>(transform: (value: T) => SortKey): (a: T, b: T) => number {
    return function(a, b) {
        const aValue = transform(a);
        const bValue = transform(b);

        if(aValue > bValue) {
            return 1;
        }
        if(aValue < bValue) {
            return -1;
        }

        return 0;
    };
}

function sortBy<T>(array: readonly T[], transform: (value: T) => SortKey): T[] {
    return [...array].sort(sortByComparison(transform));
}

export = { flatten, flatMap, partition, sortBy };
