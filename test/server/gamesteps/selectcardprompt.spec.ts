import {spiedGame, spiedPlayer, spiedCard} from '../../helpers/fixtures.js';
import {spyObject, type SpyMethods, type WithSpies} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {PlayTarget} from '../../../server/game/types/standardPlay.js';
import type {CardSelectionProperties} from '../../../server/game/types/prompts.js';
type Card = WithSpies<DrawCard, 'allowGameAction' | 'getType'> & {name?: string; selected?: boolean};
type Properties = CardSelectionProperties<PlayTarget, Player, undefined, string> & SpyMethods<'cardCondition' | 'onSelect' | 'onMenuCommand' | 'onCancel'>;
interface Fixture {
    game: WithSpies<Game, 'getPlayers' | 'getNumberOfPlayers' | 'isSolo'>;
    player: Player;
    otherPlayer: Player;
    card: Card;
    previousCard: Card;
    card2: Card;
    card3: Card;
    mustSelectCard1: Card;
    mustSelectCard2: Card;
    properties: Properties;
    prompt: SelectCardPrompt<PlayTarget, Player, undefined, Game, string>;
    maxStatSpy: jasmine.Spy;
    cardStatSpy: jasmine.Spy;
}
import SelectCardPrompt = require('../../../server/game/gamesteps/selectcardprompt.js');

describe('the SelectCardPrompt', function(this: Fixture) {
    function createCardSpy(properties: Partial<Card> = {}): Card {
        const card = spiedCard(['allowGameAction', 'getType']);
        card.getType.and.returnValue('dude');
        card.allowGameAction.and.returnValue(true);
        Object.assign(card, properties);
        card.toString = function() {
            return JSON.stringify({ name: properties.name || 'card' });
        };
        return card;
    }

    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['getPlayers', 'getNumberOfPlayers', 'isSolo']);
        this.game.getPlayers.and.returnValue([]);
        this.game.allCards = [createCardSpy(), createCardSpy(), createCardSpy()];

        this.player = spiedPlayer(['setPrompt', 'cancelPrompt', 'clearSelectableCards', 'clearSelectedCards', 'setSelectableCards', 'setSelectedCards']);
        this.player.cardsInPlay = [];
        this.otherPlayer = spiedPlayer(['setPrompt', 'cancelPrompt', 'clearSelectableCards', 'clearSelectedCards', 'setSelectableCards', 'setSelectedCards']);
        this.card = createCardSpy({ name: 'card', controller: this.player });

        this.player.cardsInPlay.push(this.card);

        this.previousCard = createCardSpy({ selected: true, controller: this.player });
        this.player.selectedCards = [this.previousCard];

        this.properties = spyObject('properties', ['cardCondition', 'onSelect', 'onMenuCommand', 'onCancel']);
    });

    describe('for a single card prompt', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.properties.numCards = 1;
            this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
        });

        it('should unselect the cards when the prompt starts', function(this: Fixture) {
            expect(this.player.clearSelectedCards).toHaveBeenCalled();
        });

        describe('the onCardClicked() function', function(this: Fixture) {
            describe('when the player is not the prompted player', function(this: Fixture) {
                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.otherPlayer, this.card)).toBe(false);
                });
            });

            describe('when the card does not match the allowed condition', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(false);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.player, this.card)).toBe(false);
                });
            });

            describe('when the specified game action is not allowed for the target', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.allowGameAction.and.returnValue(false);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.player, this.card)).toBe(false);
                });
            });

            describe('when the card is not of the correct type', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                    this.card.getType.and.returnValue('dude');
                    this.properties.cardType = ['action'];
                    this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.player, this.card)).toBe(false);
                });
            });

            describe('when the card does match the condition', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                });

                it('should call the onSelect event', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card);
                    expect(this.properties.onSelect).toHaveBeenCalledWith(this.player, this.card);
                });

                describe('when onSelect returns true', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.properties.onSelect.and.returnValue(true);
                    });

                    it('should complete the prompt', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.prompt.isComplete()).toBe(true);
                    });

                    it('should reselect the card when the prompt is completed', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        this.prompt.continue();

                        expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.previousCard]);
                    });
                });

                describe('when onSelect returns false', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.properties.onSelect.and.returnValue(false);
                    });

                    it('should not complete the prompt', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.prompt.isComplete()).toBe(false);
                    });
                });
            });
        });

        describe('the onMenuCommand() function', function(this: Fixture) {
            describe('when the player is not the prompted player', function(this: Fixture) {
                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onMenuCommand(this.otherPlayer, '')).toBe(false);
                });
            });

            describe('when the player is the prompted player', function(this: Fixture) {
                describe('when the done button is clicked', function(this: Fixture) {
                    it('should call the onCancel event', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'done');
                        expect(this.properties.onCancel).toHaveBeenCalled();
                    });

                    it('should complete the prompt', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'done');
                        expect(this.prompt.isComplete()).toBe(true);
                    });
                });

                describe('when an additional button is clicked', function(this: Fixture) {
                    it('should not call onSelect', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'another');
                        expect(this.properties.onSelect).not.toHaveBeenCalled();
                    });

                    it('should not call the onCancel event', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'another');
                        expect(this.properties.onCancel).not.toHaveBeenCalled();
                    });

                    it('should call the onMenuCommand event', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'another');
                        expect(this.properties.onMenuCommand).toHaveBeenCalledWith(this.player, 'another');
                    });

                    describe('when the menu handler returns false', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.properties.onMenuCommand.and.returnValue(false);
                        });

                        it('should not complete the prompt', function(this: Fixture) {
                            this.prompt.onMenuCommand(this.player, 'another');
                            expect(this.prompt.isComplete()).toBe(false);
                        });
                    });

                    describe('when the menu handler returns true', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.properties.onMenuCommand.and.returnValue(true);
                        });

                        it('should complete the prompt', function(this: Fixture) {
                            this.prompt.onMenuCommand(this.player, 'another');
                            expect(this.prompt.isComplete()).toBe(true);
                        });

                        it('should reselect the card when the prompt is completed', function(this: Fixture) {
                            this.prompt.onMenuCommand(this.player, 'another');
                            this.prompt.continue();

                            expect(this.previousCard.selected).toBe(true);
                        });
                    });
                });
            });
        });
    });

    describe('for a multiple card prompt', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.card2 = createCardSpy();
            this.properties.numCards = 2;
            this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
        });

        describe('the onCardClicked() function', function(this: Fixture) {
            describe('when the player is not the prompted player', function(this: Fixture) {
                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.otherPlayer, this.card)).toBe(false);
                });
            });

            describe('when the card does not match the allowed condition', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(false);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.player, this.card)).toBe(false);
                });
            });

            describe('when the card does match the condition', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                });

                describe('selecting a card owned by the prompted player', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.controller = this.player;
                    });

                    it('should select the card if it is not selected', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.card]);
                        expect(this.prompt.selectedCards).toContain(this.card);
                        expect(this.prompt.selectedCards.length).toBe(1);
                    });

                    it('should unselect the card if it is selected', function(this: Fixture) {
                        this.prompt.selectedCards = [this.card];
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.player.setSelectedCards).toHaveBeenCalledWith([]);
                        expect(this.prompt.selectedCards).not.toContain(this.card);
                        expect(this.prompt.selectedCards.length).toBe(0);
                    });

                    it('should not call onSelect', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.properties.onSelect).not.toHaveBeenCalled();
                    });
                });

                describe('selecting a card owned by another player', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.card.controller = this.otherPlayer;
                    });

                    it('should select the card if it is not selected', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.card]);
                        expect(this.prompt.selectedCards).toContain(this.card);
                        expect(this.prompt.selectedCards.length).toBe(1);
                    });

                    it('should unselect the card if it is selected', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.player.setSelectedCards).toHaveBeenCalledWith([]);
                        expect(this.prompt.selectedCards).not.toContain(this.card);
                        expect(this.prompt.selectedCards.length).toBe(0);
                    });

                    it('should not call onSelect', function(this: Fixture) {
                        this.prompt.onCardClicked(this.player, this.card);
                        expect(this.properties.onSelect).not.toHaveBeenCalled();
                    });
                });
            });

            describe('when selecting unlimited cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.numCards = 0;
                    this.properties.cardCondition.and.returnValue(true);
                    this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
                    this.prompt.onCardClicked(this.player, this.card);
                    this.prompt.onCardClicked(this.player, this.card2);
                    this.card3 = createCardSpy({ controller: this.player });
                });

                it('should select the card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card3);
                    expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.card, this.card2, this.card3]);
                });
            });

            describe('when selecting more cards than the numCards property', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                    this.prompt.onCardClicked(this.player, this.card);
                    this.prompt.onCardClicked(this.player, this.card2);
                    this.card3 = createCardSpy();
                });

                it('should not select the card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card3);
                    expect(this.card3.selected).toBeFalsy();
                });

                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onCardClicked(this.player, this.card3)).toBe(false);
                });
            });
        });

        describe('the onMenuCommand() function', function(this: Fixture) {
            describe('when the player is not the prompted player', function(this: Fixture) {
                it('should return false', function(this: Fixture) {
                    expect(this.prompt.onMenuCommand(this.otherPlayer, 'done')).toBe(false);
                });
            });

            describe('when no cards have been selected', function(this: Fixture) {
                it('should not call onSelect', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.properties.onSelect).not.toHaveBeenCalled();
                });

                it('should call the onCancel event', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.properties.onCancel).toHaveBeenCalled();
                });

                it('should complete the prompt', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.prompt.isComplete()).toBe(true);
                });
            });

            describe('when cards have been selected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                    this.prompt.onCardClicked(this.player, this.card);
                    this.prompt.onCardClicked(this.player, this.card2);
                });

                it('should not call the onCancel event', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.properties.onCancel).not.toHaveBeenCalled();
                });

                it('should call the onSelect event with an array of cards', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.properties.onSelect).toHaveBeenCalledWith(this.player, [this.card, this.card2]);
                });

                describe('when onSelect returns true', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.properties.onSelect.and.returnValue(true);
                    });

                    it('should complete the prompt', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'done');
                        expect(this.prompt.isComplete()).toBe(true);
                    });

                    it('should clear selection of the cards', function(this: Fixture) {
                        this.prompt.onMenuCommand(this.player, 'done');
                        expect(this.player.clearSelectedCards).toHaveBeenCalled();
                    });
                });

                describe('when onSelect returns false', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.properties.onSelect.and.returnValue(false);
                        this.prompt.onMenuCommand(this.player, 'done');
                    });

                    it('should not complete the prompt', function(this: Fixture) {
                        expect(this.prompt.isComplete()).toBe(false);
                    });

                    it('should clear selections', function(this: Fixture) {
                        expect(this.player.clearSelectedCards).toHaveBeenCalled();
                    });

                    it('should remove select cards on the prompt', function(this: Fixture) {
                        expect(this.prompt.selectedCards.length).toBe(0);
                    });
                });
            });

            describe('when cards have been selected and unselected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties.cardCondition.and.returnValue(true);
                    this.prompt.onCardClicked(this.player, this.card);
                    this.prompt.onCardClicked(this.player, this.card2);
                    this.prompt.onCardClicked(this.player, this.card);
                });

                it('should call the onSelect event with only the cards still selected', function(this: Fixture) {
                    this.prompt.onMenuCommand(this.player, 'done');
                    expect(this.properties.onSelect).toHaveBeenCalledWith(this.player, [this.card2]);
                });
            });
        });
    });

    describe('for stat-based prompts', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.maxStatSpy = jasmine.createSpy('maxStat');
            this.maxStatSpy.and.returnValue(1);
            this.cardStatSpy = jasmine.createSpy('cardStat');
            this.properties = {...this.properties, mode: 'maxStat', maxStat: this.maxStatSpy, cardStat: this.cardStatSpy};
            this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
        });

        describe('checkCardCondition()', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.cardCondition.and.returnValue(true);
                this.card.getType.and.returnValue('dude');
            });

            describe('when the card is not selected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.prompt.selectedCards = [];
                });

                describe('and the card will not put it past the max', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardStatSpy.and.returnValue(1);
                    });

                    it('should return true', function(this: Fixture) {
                        expect(this.prompt.checkCardCondition(this.card)).toBe(true);
                    });
                });

                describe('and the card will put it past the max', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardStatSpy.and.returnValue(2);
                    });

                    it('should return false', function(this: Fixture) {
                        expect(this.prompt.checkCardCondition(this.card)).toBe(false);
                    });
                });
            });

            describe('when the card is already selected and is therefore being unselected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.prompt.selectedCards = [this.card];
                });

                describe('and the card will not put it past the max', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardStatSpy.and.returnValue(1);
                    });

                    it('should return true', function(this: Fixture) {
                        expect(this.prompt.checkCardCondition(this.card)).toBe(true);
                    });
                });

                describe('and the card will put it past the max', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardStatSpy.and.returnValue(2);
                    });

                    it('should return true', function(this: Fixture) {
                        expect(this.prompt.checkCardCondition(this.card)).toBe(true);
                    });
                });
            });
        });
    });

    describe('for prompts with must-select cards', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.properties.cardCondition.and.returnValue(true);

            this.mustSelectCard1 = createCardSpy({ name: 'mustSelect1', controller: this.player });
            this.mustSelectCard2 = createCardSpy({ name: 'mustSelect2', controller: this.player });
            this.properties.mustSelect = [this.mustSelectCard1, this.mustSelectCard2];
        });

        describe('and there are fewer must-select cards than the limit for the prompt', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                // Unlimited selector
                this.properties.numCards = 0;
                this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
            });

            describe('constructor()', function(this: Fixture) {
                it('pre-selects the must-select cards', function(this: Fixture) {
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard1);
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard2);
                });

                it('sets the selection on the player', function(this: Fixture) {
                    expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.mustSelectCard1, this.mustSelectCard2]);
                });
            });

            describe('onCardClicked()', function(this: Fixture) {
                it('cannot unselect a must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.mustSelectCard1);
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard1);
                });

                it('can select a non-must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card);
                    expect(this.prompt.selectedCards).toContain(this.card);
                });

                it('can unselect a non-must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card);
                    this.prompt.onCardClicked(this.player, this.card);
                    expect(this.prompt.selectedCards).not.toContain(this.card);
                });
            });
        });

        describe('and there are more must-select cards than the limit for the prompt', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.numCards = 1;
                this.properties.multiSelect = true;
                this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
            });

            describe('constructor()', function(this: Fixture) {
                it('does not pre-select the must-select cards', function(this: Fixture) {
                    expect(this.prompt.selectedCards).not.toContain(this.mustSelectCard1);
                    expect(this.prompt.selectedCards).not.toContain(this.mustSelectCard2);
                });
            });

            describe('onCardClicked()', function(this: Fixture) {
                it('can select a must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.mustSelectCard1);
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard1);
                });

                it('can unselect a must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.mustSelectCard1);
                    this.prompt.onCardClicked(this.player, this.mustSelectCard1);
                    expect(this.prompt.selectedCards).not.toContain(this.mustSelectCard1);
                });

                it('cannot select a non-must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card);
                    expect(this.prompt.selectedCards).not.toContain(this.card);
                });
            });
        });

        describe('and there are exactly the number of must-select cards as the limit', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.numCards = 2;
                this.prompt = new SelectCardPrompt<PlayTarget, Player, undefined, Game, string>(this.game, this.player, this.properties);
            });

            describe('constructor()', function(this: Fixture) {
                it('pre-selects the must-select cards', function(this: Fixture) {
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard1);
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard2);
                });

                it('sets the selection on the player', function(this: Fixture) {
                    expect(this.player.setSelectedCards).toHaveBeenCalledWith([this.mustSelectCard1, this.mustSelectCard2]);
                });
            });

            describe('onCardClicked()', function(this: Fixture) {
                it('cannot unselect a must-select card', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.mustSelectCard1);
                    expect(this.prompt.selectedCards).toContain(this.mustSelectCard1);
                });

                it('cannot select additional non-must-select cards beyond the limit', function(this: Fixture) {
                    this.prompt.onCardClicked(this.player, this.card);
                    expect(this.prompt.selectedCards).not.toContain(this.card);
                });
            });
        });
    });
});
