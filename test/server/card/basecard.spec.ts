import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
import DrawCard = require('../../../server/game/drawcard.js');
import CardAction = require('../../../server/game/cardaction.js');
import type TownsquareCard from '../../../server/game/townsquarecard.js';
type Action = CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
interface Fixture {
    testCard: EngineCardData;
    game: WithSpies<Game, 'isCardVisible' | 'raiseEvent'>;
    owner: Player;
    anotherPlayer: Player;
    card: DrawCard;
    actionSpy1: WithSpies<Action, 'execute'>;
    actionSpy2: WithSpies<Action, 'execute'>;
    summary: ReturnType<DrawCard['getSummary']>;
    restrictionSpy1: {isMatch: jasmine.Spy
}; restrictionSpy2: {isMatch: jasmine.Spy};
}
import BaseCard = require('../../../server/game/basecard.js');
import KeywordsProperty = require('../../../server/game/PropertyTypes/KeywordsProperty.js');

describe('BaseCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.testCard = { code: '111', title: 'test 1', gang_code: 'neutral' };
        this.game = spiedGame(['isCardVisible', 'raiseEvent']);
        this.owner = spyMethods(playerFixture(this.game), ['getCardSelectionState', 'isSpectator']);
        spyOn(this.game.effectEngine, 'getAppliedEffectsOnTarget').and.returnValue([]);
        this.owner.game = this.game;
        this.card = new DrawCard(this.owner, this.testCard);
    });

    describe('when new instance created', function(this: Fixture) {
        it('should generate a new uuid', function(this: Fixture) {
            expect(this.card.uuid).not.toBeUndefined();
        });
    });

    describe('.parseKeywords', function(this: Fixture) {
        it('parses keywords without numeric value', function(this: Fixture) {
            const keywords = new KeywordsProperty('Private • Ranch • Out of Town');
            expect(keywords.size()).toBe(3);
            expect(keywords.getValues()).toContain('private');
            expect(keywords.getValues()).toContain('ranch');
            expect(keywords.getValues()).toContain('out of town');
        });

        it('parses keywords with numeric values', function(this: Fixture) {
            const keywords = new KeywordsProperty('Blessed 1 • Mad Scientist 0 • Difficulty 8');

            expect(keywords.size()).toBe(3);
            expect(keywords.getValues()).toContain('blessed');
            expect(keywords.getValues()).toContain('mad scientist');
            expect(keywords.getValues()).toContain('difficulty');
            expect(keywords.modifiers['blessed'].printed).toBe(1);
            expect(keywords.modifiers['mad scientist'].printed).toBe(0);
            expect(keywords.modifiers['difficulty'].printed).toBe(8);
        });

        it('parses difficulty keywords', function(this: Fixture) {
            const keywords1 = new KeywordsProperty('Gadget 6');
            const keywords2 = new KeywordsProperty('Miracle 7');
            const keywords3 = new KeywordsProperty('Hex 9');
            const keywords4 = new KeywordsProperty('Spirit 5');

            expect(keywords1.size()).toBe(1);
            expect(keywords2.size()).toBe(1);
            expect(keywords3.size()).toBe(1);
            expect(keywords4.size()).toBe(1);
            expect(keywords1.getValues()).toContain('gadget');
            expect(keywords2.getValues()).toContain('miracle');
            expect(keywords3.getValues()).toContain('hex');
            expect(keywords4.getValues()).toContain('spirit');
            expect(keywords1.modifiers['difficulty'].printed).toBe(6);
            expect(keywords2.modifiers['difficulty'].printed).toBe(7);
            expect(keywords3.modifiers['difficulty'].printed).toBe(9);
            expect(keywords4.modifiers['difficulty'].printed).toBe(5);
        });
    });

    describe('doAction()', function(this: Fixture) {
        describe('when there is no action for the card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.abilities.actions = [];
            });

            it('does not crash', function(this: Fixture) {
                expect(() => this.card.doAction(this.owner, 0)).not.toThrow();
            });
        });

        describe('when there are actions for the card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.actionSpy1 = spyMethods(new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.game, this.card, {title: 'Fixture action', handler: () => true}), ['execute']);
                this.actionSpy2 = spyMethods(new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.game, this.card, {title: 'Fixture action', handler: () => true}), ['execute']);
                this.card.abilities.actions = [this.actionSpy1, this.actionSpy2];
            });

            it('should call execute on the action with the appropriate index', function(this: Fixture) {
                this.card.doAction(this.owner, 1);
                expect(this.actionSpy2.execute).toHaveBeenCalledWith(this.owner);
            });

            it('should handle out of bounds indices', function(this: Fixture) {
                this.card.doAction(this.owner, 3);
                expect(this.actionSpy1.execute).not.toHaveBeenCalled();
                expect(this.actionSpy2.execute).not.toHaveBeenCalled();
            });
        });
    });

    describe('getSummary', function(this: Fixture) {
        describe('when is visible to the active player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.isCardVisible.and.returnValue(true);
                this.summary = this.card.getSummary(this.owner);
            });

            describe('and card is faceup', function(this: Fixture) {
                it('should return card data', function(this: Fixture) {
                    expect(this.summary.uuid).toEqual(this.card.uuid);
                    expect(('title' in this.summary ? this.summary.title : undefined)).toEqual(this.testCard.title);
                    expect(('code' in this.summary ? this.summary.code : undefined)).toEqual(this.testCard.code);
                });

                it('should not return facedown', function(this: Fixture) {
                    expect(this.summary.facedown).toBeFalsy();
                });
            });

            describe('and card is facedown', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.facedown = true;
                    this.summary = this.card.getSummary(this.owner);
                });

                it('should return card data', function(this: Fixture) {
                    expect(this.summary.uuid).toEqual(this.card.uuid);
                    expect(('title' in this.summary ? this.summary.title : undefined)).toEqual(this.testCard.title);
                    expect(('code' in this.summary ? this.summary.code : undefined)).toEqual(this.testCard.code);
                });

                it('should return facedown', function(this: Fixture) {
                    expect(this.summary.facedown).toBe(true);
                });
            });
        });

        describe('when is not visible to active player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.isCardVisible.and.returnValue(false);
                this.anotherPlayer = spyMethods(playerFixture(this.game, 'Opponent'), ['getCardSelectionState']);
                this.summary = this.card.getSummary(this.anotherPlayer);
            });

            describe('and card is faceup', function(this: Fixture) {
                it('should return no card data', function(this: Fixture) {
                    expect(('title' in this.summary ? this.summary.title : undefined)).toBeUndefined();
                    expect(('code' in this.summary ? this.summary.code : undefined)).toBeUndefined();
                });

                it('should return the uuid', function(this: Fixture) {
                    expect(this.summary.uuid).not.toBeUndefined();
                });

                it('should return facedown', function(this: Fixture) {
                    expect(this.summary.facedown).toBe(true);
                });
            });

            describe('and card is facedown', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.facedown = true;
                    this.summary = this.card.getSummary(this.anotherPlayer);
                });

                it('should return no card data', function(this: Fixture) {
                    expect(('title' in this.summary ? this.summary.title : undefined)).toBeUndefined();
                    expect(('code' in this.summary ? this.summary.code : undefined)).toBeUndefined();
                });

                it('should return facedown', function(this: Fixture) {
                    expect(this.summary.facedown).toBe(true);
                });

                it('should return the uuid', function(this: Fixture) {
                    expect(this.summary.uuid).not.toBeUndefined();
                });
            });
        });
    });

    describe('allowGameAction()', function(this: Fixture) {
        describe('when there are no restrictions', function(this: Fixture) {
            it('should return true', function(this: Fixture) {
                expect(this.card.allowGameAction('ace')).toBe(true);
            });
        });

        describe('when there are restrictions', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.pushAbilityContext({game: this.game, player: this.owner});
                this.restrictionSpy1 = jasmine.createSpyObj('restriction', ['isMatch']);
                this.restrictionSpy2 = jasmine.createSpyObj('restriction', ['isMatch']);
                this.card.addAbilityRestriction(this.restrictionSpy1);
                this.card.addAbilityRestriction(this.restrictionSpy2);
            });

            it('should check each restriction', function(this: Fixture) {
                this.card.allowGameAction('ace');
                expect(this.restrictionSpy1.isMatch).toHaveBeenCalledWith('ace', this.game.currentAbilityContext, this.owner);
                expect(this.restrictionSpy2.isMatch).toHaveBeenCalledWith('ace', this.game.currentAbilityContext, this.owner);
            });

            describe('and there are no matching restrictions', function(this: Fixture) {
                it('should return true', function(this: Fixture) {
                    expect(this.card.allowGameAction('ace')).toBe(true);
                });
            });

            describe('and at least one matches', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.restrictionSpy2.isMatch.and.returnValue(true);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.card.allowGameAction('ace')).toBe(false);
                });
            });
        });
    });

    describe('tokens', function(this: Fixture) {
        it('should not have tokens by default', function(this: Fixture) {
            expect(this.card.hasToken('foo')).toBe(false);
        });

        describe('adding a token', function(this: Fixture) {
            it('should increase the tokens by the given amount', function(this: Fixture) {
                this.card.modifyToken('foo', 1);

                expect(this.card.tokens.foo).toBe(1);
                expect(this.card.hasToken('foo')).toBe(true);
            });
        });

        describe('removing an existing tokens', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.modifyToken('foo', 2);
            });

            it('should reduce the tokens by the given amount', function(this: Fixture) {
                this.card.modifyToken('foo', -1);

                expect(this.card.tokens.foo).toBe(1);
                expect(this.card.hasToken('foo')).toBe(true);

                this.card.modifyToken('foo', -1);
                expect(this.card.hasToken('foo')).toBe(false);
            });
        });

        describe('remove a missing token', function(this: Fixture) {
            it('should not set the token value', function(this: Fixture) {
                this.card.modifyToken('foo', -1);

                expect(this.card.tokens.foo).toBeUndefined();
                expect(this.card.hasToken('foo')).toBe(false);
            });
        });
    });
});
