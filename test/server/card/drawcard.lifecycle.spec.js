const DrawCard = require('../../../server/game/drawcard.js');

describe('Draw card lifecycle migration regressions', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent']);
        this.owner = {game: this.game};
        this.makeCard = data => new DrawCard(this.owner, data || {});
    });

    it('retains absent upkeep and its arithmetic behavior', function() {
        const card = this.makeCard();
        expect(card.upkeep).toBeUndefined();
        card.modifyUpkeep(2);
        expect(Number.isNaN(card.upkeep)).toBe(true);
        expect(card.permanentUpkeep).toBe(2);
    });

    it('preserves token state within an area and detaches from the previous parent', function() {
        const card = this.makeCard({type_code: 'goods'});
        const oldParent = this.makeCard({type_code: 'dude'});
        const newParent = this.makeCard({type_code: 'dude'});
        oldParent.attachments.push(card);
        card.parent = oldParent;
        card.location = 'play area';
        card.tokens = {bounty: 3};
        card.moveTo('play area', false, newParent);
        expect(oldParent.attachments).toEqual([]);
        expect(card.parent).toBe(newParent);
        expect(card.tokens.bounty).toBe(3);
        expect(this.game.raiseEvent).not.toHaveBeenCalled();
    });

    it('clones attachment and token collections while retaining shared permission references', function() {
        const card = this.makeCard({keywords: 'Private'});
        const attachment = this.makeCard();
        card.attachments.push(attachment);
        card.tokens = {bounty: 2};
        const clone = card.createSnapshot();
        expect(clone).not.toBe(card);
        expect(clone.attachments[0]).not.toBe(attachment);
        expect(clone.tokens).toEqual(card.tokens);
        expect(clone.tokens).not.toBe(card.tokens);
        expect(clone.options).toBe(card.options);
    });

    it('retains missing conditional permissions and boolean precedence', function() {
        const card = this.makeCard();
        card.options.add('cannotFlee', card, () => undefined);
        expect(card.cannotFlee()).toBeUndefined();
        card.options.add('cannotFlee', card, () => true);
        expect(card.cannotFlee()).toBe(true);
    });
});
