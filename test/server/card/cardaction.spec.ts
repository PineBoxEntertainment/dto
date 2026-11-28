import {spiedGame, spiedPlayer, spiedCard, player as playerFixture} from '../../helpers/fixtures.js';
import {spyMethods, spyObject, type WithSpies, type SpyMethods} from '../../helpers/spies.js';
import {actionContext} from '../../helpers/actionContext.js';
import {immediateEvent} from '../../helpers/immediateEvent.js';
import {defined} from '../../helpers/assertions.js';
import AbilityUsage = require('../../../server/game/abilityusage.js');
import PlayWindow = require('../../../server/game/gamesteps/playwindow.js');
import Event = require('../../../server/game/event.js');
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';
import type TownsquareCard from '../../../server/game/townsquarecard.js';
import type {StandardPlayContext} from '../../../server/game/types/standardPlay.js';
import type {CardActionMenu} from '../../../server/game/types/cardActions.js';
type Action = CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
type Properties = ConstructorParameters<typeof CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>>[2];
interface Fixture {
    gameSpy: WithSpies<Game, 'on' | 'popAbilityContext' | 'pushAbilityContext' | 'removeListener' | 'raiseEvent' | 'resolveAbility' | 'resolveGameAction' | 'isShootoutPlayWindow' | 'getCurrentPlayWindowName'>;
    playerSpy: WithSpies<Player, 'canTrigger' | 'isAllowed' | 'isSpectator'>;
    otherPlayerSpy: WithSpies<Player, 'canTrigger' | 'isAllowed' | 'isSpectator'>;
    cardSpy: WithSpies<DrawCard, 'isAnyBlank' | 'getType' | 'hasKeyword' | 'canUseControllerAbilities'>;
    handlerSpy: jasmine.Spy;
    usageSpy: WithSpies<AbilityUsage, 'increment' | 'isUsed' | 'registerEvents' | 'unregisterEvents'>;
    properties: Properties;
    context: StandardPlayContext;
    action: Action;
    player: Player;
    otherPlayer: Player;
    condition: jasmine.Spy;
    costSpy: SpyMethods<'canPay' | 'pay' | 'canUnpay' | 'unpay'>;
    bottomContext: StandardPlayContext;
    topContext: StandardPlayContext;
    result: boolean;
    menuItem: CardActionMenu<string>;
    handler: jasmine.Spy;
}
import CardAction = require('../../../server/game/cardaction.js');

describe('CardAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['on', 'popAbilityContext', 'pushAbilityContext', 'removeListener', 'raiseEvent', 'resolveAbility', 'resolveGameAction', 'isShootoutPlayWindow', 'getCurrentPlayWindowName']);
        this.gameSpy.resolveGameAction.and.returnValue(new Event('resolved', {}));
        this.gameSpy.currentPhase = 'high noon';

        this.playerSpy = spiedPlayer(['canTrigger', 'isAllowed', 'isSpectator']);
        this.playerSpy.canTrigger.and.returnValue(true);
        this.playerSpy.isAllowed.and.returnValue(true);
        this.playerSpy.isSpectator.and.returnValue(false);

        this.otherPlayerSpy = spiedPlayer(['canTrigger', 'isAllowed', 'isSpectator']);
        this.otherPlayerSpy.canTrigger.and.returnValue(true);
        this.otherPlayerSpy.isAllowed.and.returnValue(true);
        this.playerSpy.isSpectator.and.returnValue(false);

        this.cardSpy = spiedCard(['isAnyBlank', 'getType', 'hasKeyword', 'canUseControllerAbilities']);
        this.handlerSpy = jasmine.createSpy('handler');

        this.usageSpy = spyMethods(new AbilityUsage({}), ['increment', 'isUsed', 'registerEvents', 'unregisterEvents']);

        this.gameSpy.raiseEvent.and.callFake(immediateEvent);

        this.properties = {
            title: 'Do the thing',
            handler: this.handlerSpy
        };
    });

    describe('constructor', function(this: Fixture) {
        describe('handler', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.context = actionContext(this.gameSpy, this.playerSpy, this.cardSpy);
            });

            describe('when handler is missing', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties = {
                        title: 'Do the thing'
                    };
                });

                it('should throw an error', function(this: Fixture) {
                    expect(() => {
                        new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                    }).toThrow();
                });
            });

            describe('when passed a handler directly', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.properties = {
                        title: 'Do the thing',
                        handler: jasmine.createSpy('handler')
                    };
                    this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                });

                it('should convert the handler to a game action', function(this: Fixture) {
                    defined(this.action.gameAction).createEvent(this.context).executeHandler();
                    expect(this.properties.handler).toHaveBeenCalledWith(this.context);
                });
            });
        });

        describe('location', function(this: Fixture) {
            it('should default to play area', function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                expect(this.action.location[0]).toBe('play area');
            });

            it('should default to hand for cards with type action', function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('action');
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                expect(this.action.location[0]).toBe('hand');
            });

            it('should use the location sent via properties', function(this: Fixture) {
                this.properties.location = 'foo';
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                expect(this.action.location[0]).toBe('foo');
            });
        });

        describe('cost', function(this: Fixture) {
            describe('when the card type is action', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardSpy.getType.and.returnValue('action');
                    this.properties.cost = [{canPay: () => true, pay: () => {}}];
                    this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                });

                it('should add the play event costs', function(this: Fixture) {
                    expect(this.action.cost.length).toBe(3);
                });
            });
        });
    });

    describe('execute()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = this.playerSpy;
            this.cardSpy.controller = this.player;
            this.cardSpy.location = 'play area';
        });

        describe('test action usage', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.action.usage = this.usageSpy;
            });

            describe('and the use count has reached the limit', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(true);

                    this.action.execute(this.player);
                });

                it('should not queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });
            });

            describe('and the use count is below the limit', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(false);
                    this.action.execute(this.player);
                });

                it('should queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).toHaveBeenCalled();
                });
            });
        });

        describe('when executed with a player other than the card controller', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.otherPlayer = this.otherPlayerSpy;
            });

            describe('and the triggeringPlayer property is not set', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                    this.action.execute(this.otherPlayer);
                });

                it('should call player isAllowed function with \'controller\'', function(this: Fixture) {
                    expect(this.otherPlayer.isAllowed).toHaveBeenCalledWith(this.cardSpy, 'controller');
                });
            });
        });

        describe('when the card is not in a location for the action', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'hand';
                this.properties.location = 'play area';
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.action.execute(this.player);
            });

            it('should not queue the ability resolver', function(this: Fixture) {
                expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
            });
        });

        describe('when the card is blank', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.isAnyBlank.and.returnValue(true);
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.action.execute(this.player);
            });

            it('should not queue the ability resolver', function(this: Fixture) {
                expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
            });
        });

        describe('when only allowed in a certain phase', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.playType = 'shootout';
                this.gameSpy.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(this.gameSpy, 'high noon', 'Noon');
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            });

            describe('and it is not that phase', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.gameSpy.getCurrentPlayWindowName.and.returnValue('high noon');
                    this.action.execute(this.player);
                });

                it('should not queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });
            });

            describe('and it is the phase', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.gameSpy.getCurrentPlayWindowName.and.returnValue('shootout plays');
                    this.action.execute(this.player);
                });

                it('should queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).toHaveBeenCalled();
                });
            });
        });

        describe('when a condition is provided', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.condition = jasmine.createSpy('condition');
                this.properties.condition = this.condition;
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            });

            describe('and the condition returns true', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.condition.and.returnValue(true);
                    this.action.execute(this.player);
                });

                it('should queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).toHaveBeenCalled();
                });
            });

            describe('and the condition returns false', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.condition.and.returnValue(false);
                    this.action.execute(this.player);
                });

                it('should not queue the ability resolver', function(this: Fixture) {
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });
            });
        });

        describe('when all conditions met', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.action.execute(this.player);
            });

            it('should queue the ability resolver', function(this: Fixture) {
                expect(this.gameSpy.resolveAbility).toHaveBeenCalled();
            });
        });
    });

    describe('deactivate()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = this.playerSpy;
            this.cardSpy.controller = this.player;
            this.cardSpy.location = 'play area';
            this.costSpy = spyObject('cost', ['canPay', 'pay', 'canUnpay', 'unpay']);
            this.costSpy.canUnpay.and.returnValue(true);
            this.properties.cost = this.costSpy;
            this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            this.bottomContext = actionContext(this.gameSpy, this.player, this.cardSpy);
            this.topContext = actionContext(this.gameSpy, this.player, this.cardSpy);
            this.action.activationContexts.push(this.bottomContext);
            this.action.activationContexts.push(this.topContext);
        });

        describe('when everything is normal', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.result = this.action.deactivate(this.player);
            });

            it('should unpay costs', function(this: Fixture) {
                expect(this.costSpy.unpay).toHaveBeenCalledWith(this.topContext);
            });

            it('should deactivate the top context', function(this: Fixture) {
                expect(this.bottomContext.abilityDeactivated).toBeFalsy();
                expect(this.topContext.abilityDeactivated).toBe(true);
            });

            it('should return true', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when there are no previous activation contexts', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action.activationContexts = [];
                this.result = this.action.deactivate(this.player);
            });

            it('should not unpay costs', function(this: Fixture) {
                expect(this.costSpy.unpay).not.toHaveBeenCalled();
            });

            it('should not deactivate the top context', function(this: Fixture) {
                expect(this.topContext.abilityDeactivated).toBeFalsy();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });

        describe('when the cost cannot be unpaid', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.costSpy.canUnpay.and.returnValue(false);
                this.result = this.action.deactivate(this.player);
            });

            it('should not unpay costs', function(this: Fixture) {
                expect(this.costSpy.unpay).not.toHaveBeenCalled();
            });

            it('should not deactivate the top context', function(this: Fixture) {
                expect(this.topContext.abilityDeactivated).toBeFalsy();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });

        describe('when the player does not control the source card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.result = this.action.deactivate(playerFixture(this.gameSpy, 'Other'));
            });

            it('should not unpay costs', function(this: Fixture) {
                expect(this.costSpy.unpay).not.toHaveBeenCalled();
            });

            it('should not deactivate the top context', function(this: Fixture) {
                expect(this.topContext.abilityDeactivated).toBeFalsy();
            });

            it('should return false', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });
    });

    describe('registerEvents()', function(this: Fixture) {
        describe('when using the default limit', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                spyOn(this.action.usage, 'registerEvents');
                this.action.registerEvents();
            });

            it('should register the default usage reset', function(this: Fixture) {
                expect(this.action.usage.registerEvents).toHaveBeenCalledWith(this.gameSpy);
            });
        });

        describe('when there is a limit', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                if(this.action.usage) {
                    this.action.usage = this.usageSpy;
                }
                this.action.registerEvents();
            });

            it('should register events for the limit', function(this: Fixture) {
                expect(this.usageSpy.registerEvents).toHaveBeenCalledWith(this.gameSpy);
            });
        });
    });

    describe('unregisterEvents()', function(this: Fixture) {
        describe('when action source is not a card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.action.abilitySourceType = 'other';
                spyOn(this.action.usage, 'unregisterEvents');
                this.action.unregisterEvents();
            });

            it('should clean up the default usage counter', function(this: Fixture) {
                expect(this.action.usage.unregisterEvents).toHaveBeenCalledWith(this.gameSpy);
            });
        });

        describe('when action source is card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                if(this.action.usage) {
                    this.action.usage = this.usageSpy;
                }
                this.action.unregisterEvents();
            });

            it('should unregister events for the limit', function(this: Fixture) {
                expect(this.usageSpy.unregisterEvents).toHaveBeenCalledWith(this.gameSpy);
            });
        });
    });

    describe('getMenuItem()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            this.menuItem = this.action.getMenuItem('arg', this.playerSpy);
        });

        it('returns the menu item format', function(this: Fixture) {
            expect(this.menuItem).toEqual(jasmine.objectContaining({ text: 'Do the thing', method: 'doAction', arg: 'arg' }));
        });

        it('returns whether the menu item is for any player', function(this: Fixture) {
            // The client passes this back to the server and is checked before
            // executing menu items that are requested by a non-controlling
            // player (e.g. Bronn).
            expect(this.menuItem['triggeringPlayer']).toBeDefined();
        });

        it('should include whether the menu item is disabled', function(this: Fixture) {
            expect(this.menuItem['disabled']).toBeDefined();
        });
    });

    describe('executeHandler()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = this.playerSpy;
            this.context = actionContext(this.gameSpy, this.player, this.cardSpy);
            this.handler = jasmine.createSpy('handler');
            this.properties.handler = this.handler;
            this.action = new CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            this.action.executeHandler(this.context);
        });

        it('should resolve the game action', function(this: Fixture) {
            //spyOn(this.gameSpy, 'resolveGameAction');

            expect(this.gameSpy.resolveGameAction).toHaveBeenCalledWith(jasmine.any(Object), this.context);
        });
    });
});
