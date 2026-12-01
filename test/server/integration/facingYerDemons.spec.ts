import type { IntegrationContext } from '../../helpers/integrationhelper.js';
import { requireDude } from '../../../server/game/types/cardScripts.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type DudeCard = require('../../../server/game/dudecard.js');
import SimultaneousEvents = require('../../../server/game/SimultaneousEvents.js');

interface Fixture extends IntegrationContext {
    caller: DudeCard;
    mark: DudeCard;
    facing: DrawCard[];
}

function playFacing(fixture: Fixture, index = 0) {
    fixture.player1.clickMenu(fixture.facing[index], 'Use ability');
    fixture.player1.clickCard(fixture.caller);
    expect(fixture.facing[index].location).toBe('discard pile');
    fixture.player2.clickPrompt('Pass');
}

function callOut(fixture: Fixture) {
    fixture.player1.clickMenu(fixture.caller, 'Call Out');
    fixture.player1.clickCard(fixture.mark);
}

function refuse(fixture: Fixture) {
    callOut(fixture);
    fixture.player2.clickPrompt('Refuse Callout');
}

describe('Facing Yer Demons', function(this: Fixture) {
    integration({ numOfPlayers: 2 }, function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player1.selectDeck(this.buildDeck({ outfitTitle: 'Law Dogs',
                cardTitles: ['Law Dogs', 'Tommy Harden', { name: 'Facing Yer Demons', count: 2 }], startingTitles: ['Tommy Harden'] }));
            this.player2.selectDeck(this.buildDeck({ outfitTitle: 'The Sloane Gang',
                cardTitles: ['The Sloane Gang', 'Barton Everest'], startingTitles: ['Barton Everest'] }));
            this.startGame();
            this.skipToHighNoonPhase();
            this.caller = requireDude(this.player1.findCardByName('Tommy Harden', 'play area'));
            this.mark = requireDude(this.player2.findCardByName('Barton Everest', 'play area'));
            this.facing = this.player1.filterCardsByName('Facing Yer Demons');
            this.facing.forEach(card => this.player1Object.moveCard(card, 'hand'));
            this.player1.moveDude(this.caller, 'townsquare');
            this.player2.moveDude(this.mark, 'townsquare');
            if(this.game.currentPlayWindow?.currentPlayer === this.player2Object) {
                this.player2.clickPrompt('Pass');
            }
        });

        it('only targets a friendly dude without attachments', function(this: Fixture) {
            const attachment = this.player1.findCardByName('Mustang');
            attachment.parent = this.caller;
            this.caller.attachments.push(attachment);
            const ability = this.facing[0].abilities.actions[0], context = ability.createContext(this.player1Object);
            expect(ability.targets[0].selector.canTarget(this.caller, context)).toBe(false);
            expect(ability.targets[0].selector.canTarget(this.mark, context)).toBe(false);
            this.caller.attachments = [];
            expect(ability.targets[0].selector.canTarget(this.caller, context)).toBe(true);
        });

        it('discards the selected card before refusing and sending the mark home booted', function(this: Fixture) {
            const bullets = Number(this.caller.bullets);
            playFacing(this);
            expect(this.caller.bullets).toBe(bullets + 2);
            const discard = this.player2Object.hand[0], handSize = this.player2Object.hand.length;
            const rejected = jasmine.createSpy('rejected').and.callFake(() => {
                expect(discard.location).toBe('discard pile');
            });
            this.game.on('onDudeRejectedCallOut', rejected);
            const discarded = jasmine.createSpy('discarded');
            this.game.on('onCardDiscarded', discarded);
            refuse(this);
            expect(this.player2).toHavePrompt('Discard 1 card(s) to refuse the callout');
            expect(this.mark.gamelocation).toBe('townsquare');
            expect(this.mark.booted).toBe(false);
            expect(rejected).not.toHaveBeenCalled();
            expect(this.player2).not.toAllowSelect(this.facing[0]);
            expect(this.player2Object.getSelectableCards().includes(this.player1Object.hand[0])).toBe(false);
            this.player2.clickCard(discard);
            this.player2.clickPrompt('Done');
            expect(this.player2Object.hand.length).toBe(handSize - 1);
            expect(discarded.calls.mostRecent().args[0].isCardEffect).toBe(false);
            expect(rejected.calls.count()).toBe(1);
            expect(this.mark.gamelocation).toBe(this.player2Object.requireOutfit().uuid);
            expect(this.mark.booted).toBe(true);
            expect(this.game.shootout).toBeNull();
        });

        it('accepts without discarding', function(this: Fixture) {
            playFacing(this);
            const hand = [...this.player2Object.hand];
            callOut(this);
            this.player2.clickPrompt('Accept Callout');
            expect(this.player2Object.hand).toEqual(hand);
            expect(this.game.shootout).not.toBeNull();
        });

        it('returns to the callout decision when payment is cancelled', function(this: Fixture) {
            playFacing(this);
            const hand = [...this.player2Object.hand];
            const rejected = jasmine.createSpy('rejected');
            this.game.on('onDudeRejectedCallOut', rejected);
            refuse(this);
            this.player2.clickPrompt('Done');
            expect(this.player2).toHavePromptButton('Accept Callout');
            expect(this.player2).toHavePromptButton('Refuse Callout');
            expect(this.player2Object.hand).toEqual(hand);
            expect(this.mark.gamelocation).toBe('townsquare');
            expect(this.mark.booted).toBe(false);
            expect(rejected).not.toHaveBeenCalled();
            this.player2.clickPrompt('Accept Callout');
            expect(this.game.shootout).not.toBeNull();
        });

        it('automatically accepts when the mark has no hand to pay with', function(this: Fixture) {
            playFacing(this);
            [...this.player2Object.hand].forEach(card => this.player2Object.moveCard(card, 'discard pile'));
            callOut(this);
            expect(this.game.shootout).not.toBeNull();
            expect(this.caller.acceptedCallout).toBe(true);
        });

        it('still charges a mark who can refuse without going home booted', function(this: Fixture) {
            playFacing(this);
            spyOn(this.mark, 'canRefuseWithoutGoingHomeBooted').and.returnValue(true);
            const discard = this.player2Object.hand[0];
            refuse(this);
            this.player2.clickCard(discard);
            this.player2.clickPrompt('Done');
            expect(discard.location).toBe('discard pile');
            expect(this.mark.gamelocation).toBe('townsquare');
            expect(this.mark.booted).toBe(false);
            expect(this.game.shootout).toBeNull();
        });

        it('accepts if payment becomes impossible before the refusal is chosen', function(this: Fixture) {
            playFacing(this);
            callOut(this);
            expect(this.player2).toHavePromptButton('Refuse Callout');
            [...this.player2Object.hand].forEach(card => this.player2Object.moveCard(card, 'discard pile'));
            this.player2.clickPrompt('Refuse Callout');
            expect(this.game.shootout).not.toBeNull();
            expect(this.caller.acceptedCallout).toBe(true);
        });

        it('requires exactly two discards for two copies', function(this: Fixture) {
            playFacing(this); playFacing(this, 1);
            const handSize = this.player2Object.hand.length, [first, second] = this.player2Object.hand;
            refuse(this);
            expect(this.player2).toHavePrompt('Discard 2 card(s) to refuse the callout');
            this.player2.clickCard(first);
            this.player2.clickPrompt('Done');
            expect(first.location).toBe('hand');
            expect(this.mark.gamelocation).toBe('townsquare');
            this.player2.clickCard(second);
            this.player2.clickPrompt('Done');
            expect(first.location).toBe('discard pile');
            expect(second.location).toBe('discard pile');
            expect(this.player2Object.hand.length).toBe(handSize - 2);
            expect(this.mark.booted).toBe(true);
            expect(this.game.shootout).toBeNull();
        });

        it('cannot refuse when too few cards in hand can be discarded', function(this: Fixture) {
            playFacing(this); playFacing(this, 1);
            const [discardable, protectedCard, ...rest] = this.player2Object.hand;
            rest.forEach(card => this.player2Object.moveCard(card, 'discard pile'));
            const allow = protectedCard.allowGameAction.bind(protectedCard);
            spyOn(protectedCard, 'allowGameAction').and.callFake((...args: Parameters<DrawCard['allowGameAction']>) => args[0] === 'discard' ? false : allow(...args));
            expect(discardable.location).toBe('hand');
            callOut(this);
            expect(this.game.shootout).not.toBeNull();
            expect(protectedCard.location).toBe('hand');
            expect(discardable.location).toBe('hand');
        });

        for(const cancelAll of [true, false]) {
            it(`does not grant a free refusal when ${cancelAll ? 'all' : 'one'} of the cost discards is cancelled`, function(this: Fixture) {
                playFacing(this); playFacing(this, 1);
                const [first, second] = this.player2Object.hand;
                const rejected = jasmine.createSpy('rejected');
                this.game.on('onDudeRejectedCallOut', rejected);
                refuse(this);
                this.game.before('undefined', event => {
                    if(event instanceof SimultaneousEvents) {
                        if(cancelAll) {
                            event.cancel();
                        } else {
                            event.childEvents[0].cancel();
                        }
                    }
                }, true, event => event instanceof SimultaneousEvents);
                this.player2.clickCard(first);
                this.player2.clickCard(second);
                this.player2.clickPrompt('Done');
                expect(rejected).not.toHaveBeenCalled();
                expect(this.mark.gamelocation).toBe('townsquare');
                expect(this.mark.booted).toBe(false);
                expect(first.location).toBe('hand');
                expect(second.location).toBe(cancelAll ? 'hand' : 'discard pile');
                expect(this.player2).toHavePromptButton('Accept Callout');
                this.player2.clickPrompt('Accept Callout');
                expect(this.game.shootout).not.toBeNull();
            });
        }
    });
});
