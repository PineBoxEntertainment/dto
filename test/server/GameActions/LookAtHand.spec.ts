import {spiedGame, player, card} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');
import type Game = require('../../../server/game/game.js');
interface Fixture {
    playerSpy: Player;
    opponentSpy: Player;
    gameSpy: WithSpies<Game, 'promptForSelect' | 'queueSimpleStep'>;
    source: DrawCard;
    contextSpy: {game: Game;
        source: DrawCard;
        player: Player
    }; props: Parameters<typeof LookAtHand.createEvent>[0]; event: ReturnType<typeof LookAtHand.createEvent>; }
import LookAtHand = require('../../../server/game/GameActions/LookAtHand');

describe('LookAtHand', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playerSpy = player(undefined, 'Player');
        this.source = card();
        this.opponentSpy = player(undefined, 'opponent');
        this.opponentSpy.hand = [card(), card()];
        this.gameSpy = spiedGame(['promptForSelect', 'queueSimpleStep']);
        spyMethods(this.gameSpy.cardVisibility, ['addRule', 'removeRule']);
        this.contextSpy = {
            player: this.playerSpy,
            game: this.gameSpy,
            source: this.source
        };
        this.props = { player: this.playerSpy, opponent: this.opponentSpy, context: this.contextSpy };
    });

    describe('allow()', function(this: Fixture) {
        describe('when the opponent has cards in hand', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.opponentSpy.hand = [card(), card()];
            });

            it('returns true', function(this: Fixture) {
                expect(LookAtHand.allow(this.props)).toBe(true);
            });
        });

        describe('when the opponent has no cards in hand', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.opponentSpy.hand = [];
            });

            it('returns false', function(this: Fixture) {
                expect(LookAtHand.allow(this.props)).toBe(false);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.event = LookAtHand.createEvent(this.props);
        });

        it('creates a onLookAtHand event', function(this: Fixture) {
            expect(this.event.name).toBe('onLookAtHand');
            expect(this.event.player).toBe(this.playerSpy);
            expect(this.event.opponent).toBe(this.opponentSpy);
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
                    activePromptTitle: 'Look at opponent\'s hand',
                    source: this.source
                }));
            });
        });
    });
});
