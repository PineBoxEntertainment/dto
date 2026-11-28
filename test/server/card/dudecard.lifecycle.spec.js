const DudeCard = require('../../../server/game/dudecard.js');
const SpellCard = require('../../../server/game/spellcard.js');

describe('Dude card migration regressions', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent']);
        this.owner = {game: this.game, outfit: {uuid: 'home'}};
        this.owner.equals = player => player === this.owner;
        this.makeDude = data => new DudeCard(this.owner, Object.assign({type_code: 'dude'}, data));
    });

    it('preserves missing grit and missing skills', function() {
        const dude = this.makeDude();
        expect(Number.isNaN(dude.getGrit())).toBe(true);
        expect(dude.getSkillRating('blessed')).toBeUndefined();
        expect(dude.getSkillCheckBonus('blessed')).toBe(0);
    });

    it('supports a zero-rated spellcaster and an attached spell', function() {
        const dude = this.makeDude({keywords: 'Huckster 0'});
        const spell = new SpellCard(this.owner, {type_code: 'spell', keywords: 'Hex 6'});
        spell.parent = dude;
        expect(dude.getSkillRating('huckster')).toBe(0);
        expect(dude.canPerformSkillOn(spell)).toBe(true);
        expect(dude.canCastSpell(spell)).toBe(true);
        spell.parent = undefined;
        expect(dude.canCastSpell(spell)).toBe(false);
    });

    it('retains stud precedence and restores the printed shooter', function() {
        const dude = this.makeDude({shooter: 'Draw'});
        const source = {};
        dude.addStudEffect(source, 'Stud');
        expect(dude.isStud()).toBe(true);
        dude.removeStudEffect(source);
        expect(dude.isDraw()).toBe(true);
    });

    it('retains shared shooter references in a snapshot', function() {
        const dude = this.makeDude({upkeep: 2, shooter: 'Stud'});
        dude.currentUpkeep = 3;
        const clone = dude.createSnapshot();
        expect(clone).toEqual(jasmine.any(DudeCard));
        expect(clone.currentUpkeep).toBe(3);
        expect(clone.studReferenceArray).toBe(dude.studReferenceArray);
        expect(clone.attachments).not.toBe(dude.attachments);
    });

    it('caps bounty changes and emits the actual change', function() {
        const dude = this.makeDude();
        dude.increaseBounty(4, 3);
        expect(dude.bounty).toBe(3);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardBountyChanged', {card: dude, amount: 3});
        dude.decreaseBounty(4, 1);
        expect(dude.bounty).toBe(1);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardBountyChanged', {card: dude, amount: -2});
    });

    it('distinguishes home-to-square movement from returning home', function() {
        const dude = this.makeDude();
        const home = {uuid: 'home', isAdjacent: () => true, isTownSquare: () => false};
        const square = {uuid: 'townsquare', isAdjacent: () => true, isTownSquare: () => true};
        expect(dude.requirementsToMove(home, square)).toEqual({canMove: true, needToBoot: false});
        expect(dude.requirementsToMove(square, home)).toEqual({canMove: true, needToBoot: true});
        dude.booted = true;
        expect(dude.requirementsToMove(home, square)).toEqual({canMove: false});
    });
});
