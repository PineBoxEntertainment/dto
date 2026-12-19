import {spiedGame, spiedPlayer, card as cardFixture} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import {reactionContext} from '../../helpers/reaction.js';
import {defined} from '../../helpers/assertions.js';
import AbilityUsage = require('../../../server/game/abilityusage.js');

import type {AbilityTriggerEvent} from '../../../server/game/types/triggeredAbilities.js';
import type {WindowContext} from '../../../server/game/types/abilityWindows.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type TownsquareCard from '../../../server/game/townsquarecard.js';
type Reaction = CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>;
type Properties = ConstructorParameters<typeof CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>>[2];
interface Fixture {
    gameSpy: WithSpies<Game, 'on' | 'getPlayers' | 'popAbilityContext' | 'pushAbilityContext' | 'queueStep' | 'removeListener' | 'registerAbility' | 'resolveGameAction' | 'wasHeadlineUsed'>;
    playerSpy: WithSpies<Player, 'canTrigger'>;
    cardSpy: WithSpies<DrawCard, 'getType' | 'isAnyBlank' | 'hasKeyword' | 'canUseControllerAbilities' | 'isTraitBlank'>;
    usageSpy: WithSpies<AbilityUsage, 'increment' | 'isUsed' | 'registerEvents' | 'unregisterEvents'>;
    properties: Properties;
    whenCondition: jasmine.Spy;
    reaction: Reaction;
    context: WindowContext;
    event: Event;
    createReaction(): Reaction;
    executeEventHandler(args?: object): void;
    meetsRequirements(): ReturnType<Reaction['meetsRequirements']>;
}
import CardTraitReaction = require('../../../server/game/cardtraitreaction.js');
import Event = require('../../../server/game/event.js');

describe('CardForcedReaction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['on', 'getPlayers', 'popAbilityContext', 'pushAbilityContext', 'queueStep', 'removeListener', 'registerAbility', 'resolveGameAction', 'wasHeadlineUsed']);
        this.gameSpy.resolveGameAction.and.returnValue(new Event('resolved', {}));
        this.playerSpy = spiedPlayer(['canTrigger']);
        this.gameSpy.getPlayers.and.returnValue([this.playerSpy]);
        this.cardSpy = spyMethods(cardFixture(this.playerSpy), ['getType', 'isAnyBlank', 'hasKeyword', 'canUseControllerAbilities', 'isTraitBlank']);
        this.cardSpy.location = 'play area';
        this.usageSpy = spyMethods(new AbilityUsage({}), ['increment', 'isUsed', 'registerEvents', 'unregisterEvents']);

        this.whenCondition = jasmine.createSpy('when condition');
        this.properties = {
            when: {
                onSomething: this.whenCondition
            },
            handler: jasmine.createSpy('handler')
        };

        this.whenCondition.and.returnValue(true);

        this.createReaction = () => {
            return new CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
        };
    });

    describe('eventHandler()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.executeEventHandler = (args: object = {}) => {
                this.event = new Event('onSomething', args);
                this.reaction = new CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.reaction.eventHandler(this.event);
            };
        });

        it('should call the when handler with the appropriate arguments', function(this: Fixture) {
            this.executeEventHandler();
            expect(this.whenCondition).toHaveBeenCalledWith(this.event);
        });

        describe('when the when condition returns false', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.whenCondition.and.returnValue(false);
                this.executeEventHandler();
            });

            it('should not register the ability', function(this: Fixture) {
                expect(this.gameSpy.registerAbility).not.toHaveBeenCalled();
            });
        });

        describe('when the when condition returns true', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.whenCondition.and.returnValue(true);
                this.executeEventHandler();
            });

            it('should register the ability', function(this: Fixture) {
                expect(this.gameSpy.registerAbility).toHaveBeenCalledWith(this.reaction, this.event);
            });
        });
    });

    describe('meetsRequirements()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.meetsRequirements = () => {
                this.event = new Event('onSomething', {});
                this.reaction = new CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
                this.reaction.usage = this.usageSpy;
                this.reaction.playerFunc = () => true;
                this.playerSpy.canTrigger.and.returnValue(true);
                this.context = defined(this.reaction.createContext(this.event)[0]);
                return this.reaction.meetsRequirements(this.context);
            };
        });

        it('should call the when handler with the appropriate arguments', function(this: Fixture) {
            this.meetsRequirements();
            expect(this.whenCondition).toHaveBeenCalledWith(this.event);
        });

        describe('when in the setup phase', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.gameSpy.currentPhase = 'setup';
            });

            it('should return true', function(this: Fixture) {
                expect(this.meetsRequirements()).toBe(true);
            });
        });

        describe('when the card has been blanked', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.isAnyBlank.and.returnValue(true);
            });

            it('should return false', function(this: Fixture) {
                expect(this.meetsRequirements()).toBe(false);
            });
        });

        describe('when the when condition returns false', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.whenCondition.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.meetsRequirements()).toBe(false);
            });
        });

        describe('when the card is not in the proper location', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'hand';
            });

            it('should return false', function(this: Fixture) {
                expect(this.meetsRequirements()).toBe(false);
            });
        });

        describe('test card trait reaction usage', function(this: Fixture) {
            describe('when card trait reaction was used', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(true);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.meetsRequirements()).toBe(false);
                });
            });

            describe('when card trait reaction was not used', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.usageSpy.isUsed.and.returnValue(false);
                });

                it('should return true', function(this: Fixture) {
                    expect(this.meetsRequirements()).toBe(true);
                });
            });
        });
    });

    describe('executeHandler', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.reaction = new CardTraitReaction<DrawCard | TownsquareCard, Player, AbilityTriggerEvent, Game, string, DrawCard>(this.gameSpy, this.cardSpy, this.properties);
            this.reaction = this.createReaction();
            this.context = reactionContext(this.gameSpy, this.playerSpy, this.cardSpy, this.reaction, new Event('onSomething', {}));
        });

        it('resolve the game action', function(this: Fixture) {
            this.reaction.executeHandler(this.context);
            expect(this.gameSpy.resolveGameAction).toHaveBeenCalledWith(jasmine.any(Object), this.context);
        });
    });

    describe('registerEvents()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.properties = {
                when: {
                    onFoo: () => true,
                    onBar: () => true
                },
                handler: () => true
            };
            this.reaction = this.createReaction();
            this.reaction.registerEvents();
        });

        it('should register all when event handlers with the proper event type suffix', function(this: Fixture) {
            expect(this.gameSpy.on).toHaveBeenCalledWith('onFoo:traitreaction', jasmine.any(Function));
            expect(this.gameSpy.on).toHaveBeenCalledWith('onBar:traitreaction', jasmine.any(Function));
            // one more call for AbilityUsage registerEvents
            expect(this.gameSpy.on).toHaveBeenCalledWith('onRoundEnded', jasmine.any(Function));
        });

        it('should not reregister events already registered', function(this: Fixture) {
            expect(this.gameSpy.on.calls.count()).toBe(3);
            this.reaction.registerEvents();
            expect(this.gameSpy.on.calls.count()).toBe(3);
        });
    });

    describe('unregisterEvents', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.properties = {
                when: {
                    onFoo: () => true,
                    onBar: () => true
                },
                handler: () => true
            };
            this.reaction = this.createReaction();
        });

        it('should unregister all previously registered when event handlers', function(this: Fixture) {
            this.reaction.registerEvents();
            this.reaction.unregisterEvents();
            expect(this.gameSpy.removeListener).toHaveBeenCalledWith('onFoo:traitreaction', jasmine.any(Function));
            expect(this.gameSpy.removeListener).toHaveBeenCalledWith('onBar:traitreaction', jasmine.any(Function));
            // one more call for AbilityUsage registerEvents
            expect(this.gameSpy.on).toHaveBeenCalledWith('onRoundEnded', jasmine.any(Function));
        });

        it('should not remove listeners when they have not been registered', function(this: Fixture) {
            this.reaction.unregisterEvents();
            expect(this.gameSpy.removeListener).not.toHaveBeenCalled();
        });

        it('should not unregister events already unregistered', function(this: Fixture) {
            this.reaction.registerEvents();
            this.reaction.unregisterEvents();
            expect(this.gameSpy.removeListener.calls.count()).toBe(3);
            this.reaction.unregisterEvents();
            expect(this.gameSpy.removeListener.calls.count()).toBe(3);
        });
    });
});
