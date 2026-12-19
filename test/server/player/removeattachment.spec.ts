import {spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import { immediateEvent } from '../../helpers/immediateEvent.js';
import type Game=require('../../../server/game/game.js');

interface Fixture {
    player: WithSpies<Player, 'addOutfitToTown'>;
    gameSpy: WithSpies<Game, 'addMessage' | 'queueSimpleStep' | 'raiseEvent'>;
    attachmentOwner: WithSpies<Player, 'addOutfitToTown'>;
    attachment: DrawCard;
    card: DrawCard;
}
import Player=require('../../../server/game/player.js');
import DrawCard=require('../../../server/game/drawcard.js');

describe('Player', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['addMessage', 'queueSimpleStep', 'raiseEvent']);
        this.gameSpy.queueSimpleStep.and.callFake((step: () => unknown) => step());
        this.player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
        this.player.deck = {};
        this.player.initialise();
        this.player.phase = 'high noon';
        this.attachmentOwner = spyMethods(new Player('2', { username: 'Player 2', settings: {} }, false, this.gameSpy), ['addOutfitToTown']);
        this.attachmentOwner.initialise();
        this.attachment = new DrawCard(this.attachmentOwner, {});
        spyOn(this.attachment, 'canAttach').and.returnValue(true);
        this.card = new DrawCard(this.player, {});
        this.card.location = 'play area';
        this.player.cardsInPlay.push(this.card);
        this.player.attach(this.attachment, this.card, 'ability');
        expect(this.card.attachments).toContain(this.attachment);

        this.gameSpy.raiseEvent.and.callFake(immediateEvent);
    });

    describe('removeAttachment', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            spyOn(this.attachment, 'leavesPlay');
            this.attachment.location = 'play area';
            this.player.removeAttachment(this.attachment);
        });
        it('should leave play', function(this: Fixture) {
            expect(this.attachment.leavesPlay).toHaveBeenCalled();
        });
        it('should remove the attachment from its parent', function(this: Fixture) {
            expect(this.card.attachments).not.toContain(this.attachment);
        });
        it('should unset its parent property', function(this: Fixture) {
            expect(this.attachment.parent).toBeUndefined();
        });
        it('should return the attachment to its owners discard pile', function(this: Fixture) {
            expect(this.attachmentOwner.hand).not.toContain(this.attachment);
            expect(this.attachmentOwner.discardPile).toContain(this.attachment);
        });
    });
});
