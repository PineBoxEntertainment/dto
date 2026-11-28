import {player as playerFixture, spiedGame, spiedCard} from '../../helpers/fixtures.js';

import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
import {Tokens} from '../../../server/game/Constants/index.js';
interface Fixture {
    testCard: EngineCardData;
    gameSpy: Game;
    card: DrawCard
}
import DrawCard = require('../../../server/game/drawcard.js');

describe('DrawCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.testCard = { code: '111', title: 'test 1' };
        this.gameSpy = spiedGame(['raiseEvent']);
        this.card = new DrawCard(playerFixture(this.gameSpy), this.testCard);
        spyOn(this.card.events, 'registerRuntime');
        spyOn(this.card.events, 'unregisterAll');
    });

    describe('moveTo()', function(this: Fixture) {
        it('should set the location', function(this: Fixture) {
            this.card.moveTo('hand');
            expect(this.card.location).toBe('hand');
        });

        describe('when the card has tokens on it', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.location = 'play area';
                this.card.modifyGhostRock(1);
                this.card.modifyToken(Tokens.bounty, 2);
            });

            describe('when moving the card between areas', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.moveTo('hand');
                });

                it('should remove any ghostrock on the card', function(this: Fixture) {
                    expect(this.card.ghostrock).toBe(0);
                });

                it('should remove any tokens on the card', function(this: Fixture) {
                    expect(this.card.tokens[Tokens.bounty]).toBeUndefined();
                });
            });

            describe('when moving the card within the same parent', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.parent = spiedCard(['removeAttachment']);
                    this.card.moveTo('play area', true, spiedCard([]));
                });

                it('should not remove any ghostrock on the card', function(this: Fixture) {
                    expect(this.card.ghostrock).toBe(1);
                });

                it('should not remove any tokens on the card', function(this: Fixture) {
                    expect(this.card.tokens[Tokens.bounty]).toBe(2);
                });
            });
        });

        describe('when the card is facedown', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.facedown = true;
            });

            describe('when moved to the play area', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.moveTo('play area');
                });

                it('should not flip the card', function(this: Fixture) {
                    expect(this.card.facedown).toBe(true);
                });
            });

            describe('when moved to somewhere other than the play area', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.moveTo('hand');
                });

                it('should flip the card', function(this: Fixture) {
                    expect(this.card.facedown).toBe(false);
                });
            });
        });

        describe('when the card has events', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.registerEvents([{foo: 'getType', bar: 'getGameElementType'}]);
            });

            describe('when in a non-event handling area', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'discard pile';
                });

                describe('and moving to another non-event handling area', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.moveTo('dead pile');
                    });

                    it('should not register events', function(this: Fixture) {
                        expect(this.card.events.registerRuntime).not.toHaveBeenCalled();
                    });

                    it('should not unregister events', function(this: Fixture) {
                        expect(this.card.events.unregisterAll).not.toHaveBeenCalled();
                    });
                });

                describe('and moving to an event handling area', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.moveTo('play area');
                    });

                    it('should register events', function(this: Fixture) {
                        expect(this.card.events.registerRuntime).toHaveBeenCalledWith([{foo: 'getType', bar: 'getGameElementType'}]);
                    });

                    it('should not unregister events', function(this: Fixture) {
                        expect(this.card.events.unregisterAll).not.toHaveBeenCalled();
                    });
                });
            });

            describe('when in an event handling area', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'play area';
                });

                describe('and moving to another event handling area', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.moveTo('play area');
                    });

                    it('should not register events', function(this: Fixture) {
                        expect(this.card.events.registerRuntime).not.toHaveBeenCalled();
                    });

                    it('should not unregister events', function(this: Fixture) {
                        expect(this.card.events.unregisterAll).not.toHaveBeenCalled();
                    });
                });

                describe('and moving to a non-event handling area', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.moveTo('draw deck');
                    });

                    it('should not register events', function(this: Fixture) {
                        expect(this.card.events.registerRuntime).not.toHaveBeenCalled();
                    });

                    it('should unregister events', function(this: Fixture) {
                        expect(this.card.events.unregisterAll).toHaveBeenCalled();
                    });
                });
            });
        });
    });
});
