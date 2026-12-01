import Constants = require('../../server/game/Constants/index.js');
import Tokens = require('../../server/game/Constants/Tokens.js');
import PhaseNames = require('../../server/game/Constants/PhaseNames.js');

describe('CommonJS constants', () => {
    it('keeps direct exports and existing case-insensitive token lookup', () => {
        expect(Constants.Tokens).toBe(Tokens);
        expect(Tokens.includes('BOUNTY')).toBe(true);
        expect(Tokens.includes('GhostRock')).toBe(true);
        expect(Tokens.includes('influence')).toBe(false);
        expect(PhaseNames.HighNoon).toBe('high noon');
        expect(Constants.BountyType.breaking).toBe('b&e');
        expect(Constants.DevilJokerCodes).toEqual(['10040', '10041']);
    });
});
