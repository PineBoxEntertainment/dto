import ArrayHelpers = require('../../server/Array.js');
const {flatten, flatMap, partition, sortBy} = ArrayHelpers;

describe('ArrayHelpers', function () {
    describe('flatten', function() {
        it('handles unnested nested arrays', function() {
            expect(flatten([1, 2, 3])).toEqual([1, 2, 3]);
        });

        it('handles shallowly nested arrays', function() {
            expect(flatten([[1, 2], [3]])).toEqual([1, 2, 3]);
        });

        it('handles deeply nested arrays', function() {
            expect(flatten([1, [2, 3], [4, [5, 6]]])).toEqual([1, 2, 3, 4, 5, 6]);
        });
    });

    describe('flatMap', function() {
        it('maps the values then flattens the resulting array', function() {
            const data = [
                { value: 1 },
                { value: [2, 3] },
                { value: [[4], [5, 6]] }
            ];
            expect(flatMap(data, item => item.value)).toEqual([1, 2, 3, 4, 5, 6]);
        });
    });

    it('partitions in input order without modifying the source', () => {
        const input = [3, 2, 1, 4];
        expect(partition(input, value => value % 2 === 0)).toEqual([[2, 4], [3, 1]]);
        expect(input).toEqual([3, 2, 1, 4]);
    });

    it('sorts a copy and retains the order of equal keys', () => {
        const first = { name: 'first', order: 1 };
        const second = { name: 'second', order: 1 };
        const input = [{ name: 'last', order: 2 }, first, second];
        expect(sortBy(input, value => value.order)).toEqual([first, second, input[0]]);
        expect(input[0].name).toBe('last');
        expect(sortBy(['z', 'a'], value => value)).toEqual(['a', 'z']);
    });

    it('passes the native map index and array to flatMap callbacks', () => {
        const input = [10, 20];
        expect(flatMap(input, (value, index, array) => [value, index, array.length])).toEqual([10, 0, 2, 20, 1, 2]);
    });
});
