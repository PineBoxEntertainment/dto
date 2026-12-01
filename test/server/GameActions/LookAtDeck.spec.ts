import {spiedGame, player, card} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');
import type Game = require('../../../server/game/game.js');
interface Fixture {
    playerSpy: Player;
    opponentSpy: Player;
    gameSpy: WithSpies<Game, 'promptForSelect'>;
    source: DrawCard;
    contextSpy: {game: Game;
        source: DrawCard;
        player: Player
    }; props: Parameters<typeof LookAtDeck.createEvent>[0]; event: ReturnType<typeof LookAtDeck.createEvent>; }
import LookAtDeck = require('../../../server/game/GameActions/LookAtDeck');

describe('LookAtDeck', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playerSpy = player(undefined, 'Player');
        this.source = card();
        this.opponentSpy = player(undefined, 'opponent');
        this.opponentSpy.drawDeck = [card(), card()];
        this.gameSpy = spiedGame(['promptForSelect']);
        this.contextSpy = {
            player: this.playerSpy,
            game: this.gameSpy,
            source: this.source
        };
        this.props = { player: this.playerSpy, lookingAt: this.opponentSpy, amount: 3, context: this.contextSpy };
    });

    describe('allow()', function(this: Fixture) {
        describe('when the opponent has cards in their deck', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.opponentSpy.drawDeck = [card(), card()];
            });

            it('returns true', function(this: Fixture) {
                expect(LookAtDeck.allow(this.props)).toBe(true);
            });
        });

        describe('when the opponent has no cards in their deck', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.opponentSpy.drawDeck = [];
            });

            it('returns false', function(this: Fixture) {
                expect(LookAtDeck.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = LookAtDeck.createEvent(this.props);
        });

        it('creates a onLookAtDeck event', function(this: Fixture) {
            expect(this.event.name).toBe('onLookAtDeck');
            expect(this.event.player).toBe(this.playerSpy);
            expect(this.event.lookingAt).toBe(this.opponentSpy);
            expect(this.event.amount).toBe(2);
        });

        describe('the event handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.event.executeHandler();
            });

            it('prompts the player', function(this: Fixture) {
                expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.playerSpy, jasmine.any(Object));
            });

            it('uses the correct prompt properties', function(this: Fixture) {
                expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(jasmine.anything(), jasmine.objectContaining({
                    activePromptTitle: 'Look at opponent\'s deck',
                    source: this.source,
                    revealTargets: true
                }));
            });

            it('sets the top cards', function(this: Fixture) {
                expect(this.event.topCards).toEqual(this.opponentSpy.drawDeck);
            });
        });
    });
});
