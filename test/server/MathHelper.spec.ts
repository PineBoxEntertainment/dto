import MathHelper = require('../../server/game/MathHelper.js');

describe('Random integer helper', () => {
    it('keeps the lower bound inclusive and upper bound exclusive', () => {
        const random = spyOn(Math, 'random').and.returnValue(0);
        expect(MathHelper.randomInt(10)).toBe(0);
        random.and.returnValue(0.999999);
        expect(MathHelper.randomInt(10)).toBe(9);
        expect(MathHelper.randomInt(1)).toBe(0);
        expect(MathHelper.randomInt(0)).toBe(0);
    });
});
