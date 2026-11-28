import type { MatchValue } from './types/selectors.js';

class Matcher {
    /**
     * Returns true if the expected value exists and equals the actual value. If
     * the expected value is an array, it returns true if the actual value is
     * contained in that array.
     */
    static containsValue<Value>(expected: MatchValue<Value>, actual: Value): boolean {
        if(expected === undefined) {
            return true;
        }

        if(Array.isArray(expected)) {
            return expected.includes(actual);
        }

        return expected === actual;
    }

    /**
     * Returns true if the expected value exists and matches the passed
     * predicate function. If the expected value is an array, it returns true if
     * at least one value in the array matches the passed predicate function.
     */
    static anyValue<Value>(expected: MatchValue<Value>, predicate: (value: Value) => boolean | null | undefined): boolean | null | undefined {
        if(expected === undefined) {
            return true;
        }

        if(Array.isArray(expected)) {
            return expected.some(value => predicate(value));
        }

        return predicate(expected);
    }

    /**
     * Returns true if the expected value exists and matches the passed
     * predicate function. If the expected value is an array, it returns true if
     * all values in the array matches the passed predicate function.
     */
    static allValues<Value>(expected: MatchValue<Value>, predicate: (value: Value) => boolean): boolean {
        if(expected === undefined) {
            return true;
        }

        if(Array.isArray(expected)) {
            return expected.every(value => predicate(value));
        }

        return predicate(expected);
    }    
}

export = Matcher;
