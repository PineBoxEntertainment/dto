import type DrawCard = require('./drawcard.js');
import type DudeCard = require('./dudecard.js');
import type LocationCard = require('./locationcard.js');
import type SpellCard = require('./spellcard.js');
import type TownsquareCard = require('./townsquarecard.js');
import type BaseCard = require('./basecard.js');
import type Player = require('./player.js');
import type Game = require('./game.js');
import type Shootout = require('./gamesteps/shootout.js');
import type {NumericStat} from './types/physicalCards.js';
import type {EffectContext, EffectPhase} from './types/effects.js';
import type {AbilityPlayType} from './types/resolution.js';
import type {PlayingType, ReducerProperties} from './types/reducers.js';
import type {GhostRockSpend} from './types/ghostRock.js';
import type {AdjacencyLocation} from './types/board.js';
import type {CardActionProperties} from './types/cardActions.js';
import type {StandardPlayContext} from './types/standardPlay.js';
import type {VisibilityRule} from './types/visibility.js';
type Viewer = Player | import('./spectator.js') | import('./anonymousspectator.js');
type Action = CardAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
type ActionProperties = CardActionProperties<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
type RestrictionController = 'any' | 'current' | 'opponent';
interface RestrictionContext {player: Player; source?: DrawCard; ability?: {card?: DrawCard; playTypePlayed(context?: RestrictionContext): AbilityPlayType | undefined; isCardAbility(): boolean} | null}
type Restriction = CannotRestriction<RestrictionContext>;
type RestrictionFactory<Target> = (controller?: RestrictionController, predicate?: ((context: RestrictionContext) => unknown) | null,
    overrideType?: string, overridePlayType?: AbilityPlayType | 'game') => {title: string; targetType?: 'shootout'; apply(target: Target): void; unapply(target: Target): void};

type OptionSource = {uuid?: string};
type OptionCondition = (context: unknown) => boolean | null | undefined;
type ReducerMatch = NonNullable<ReducerProperties<DrawCard, StandardPlayContext>['match']>;
type DynamicStat = 'bullets' | 'influence' | 'value' | 'production' | 'control' | 'upkeep';
interface StudContext {source?: {uuid: string}}
interface FactoryContext extends EffectContext<BaseCard, Game> {
    restrictions?: Record<string, Restriction[]>;
    dynamicAdjacency?: Record<string, AdjacencyLocation[]>;
    setMaxBullets?: Record<string, number | null>;
    setMinBullets?: Record<string, number>;
    setMaxInfByLocation?: Record<string, number>;
    controlDeterminator?: Record<string, string | undefined>;
    changeAmount?: Record<string, number>;
    dynamicSkillRating?: Record<string, number>;
    dynamicHandRank?: Record<string, number>;
    dynamicKeywords?: Record<string, string[]>;
    cardActionIndex?: Record<string, number>;
    removeFromGame?: Record<string, import('./types/gameActions.js').CardLocation | undefined>;
    originalController?: Record<string, Player>;
    canSpendGhostRock?: Record<string, GhostRockSource>;
    setGritFunc?: Record<string, DudeCard['gritFunc']>;
    reducers?: CostReducer<DrawCard, StandardPlayContext, Game, BaseCard>[];
    lookAtTopCard?: Record<string, VisibilityRule<DrawCard, Viewer>>;
    revealTopCard?: Record<string, VisibilityRule<DrawCard, Viewer>>;
    dynamicBullets?: Record<string, number>;
    dynamicInfluence?: Record<string, number>;
    dynamicValue?: Record<string, number>;
    dynamicProduction?: Record<string, number>;
    dynamicControl?: Record<string, number>;
    dynamicUpkeep?: Record<string, number>;
}
import uuid = require('uuid');

import CardTextDefinition = require('./CardTextDefinition');
import CostReducer = require('./costreducer.js');
import PlayableLocation = require('./playablelocation.js');
import CannotRestriction = require('./cannotrestriction.js');
import GhostRockSource = require('./GhostRockSource.js');
import CardAction = require('./cardaction');
import PlayingTypes = require('./Constants/PlayingTypes');

function cannotEffect(type: string | undefined, playType: AbilityPlayType | 'game' | undefined, titleFunc: ((suffix: string) => string) | undefined, targetType: 'shootout'): RestrictionFactory<Shootout>;
function cannotEffect(type?: string, playType?: AbilityPlayType | 'game', titleFunc?: (suffix: string) => string, targetType?: ''): RestrictionFactory<DrawCard>;
function cannotEffect(type: string = 'any', playType: AbilityPlayType | 'game' = 'any', titleFunc: (suffix: string) => string = () => '', targetType: '' | 'shootout' = ''): RestrictionFactory<DrawCard | Shootout> {
    return function(controller?: RestrictionController, predicate?: ((context: RestrictionContext) => unknown) | null, overrideType?: string, overridePlayType?: AbilityPlayType | 'game') {
        const finalType = overrideType ? overrideType : type;
        const finalPlayType = overridePlayType ? overridePlayType : playType;
        const title = titleFunc(controller === 'opponent' ? ' opponent' : '');
        if(targetType === 'shootout') {
            return shootoutRestrictionEffect(new CannotRestriction(finalType, finalPlayType, controller, predicate), title);
        }
        return cardRestrictionEffect(new CannotRestriction(finalType, finalPlayType, controller, predicate), title);
    };
}

// if specific ability play type cannot be played on card (e.g. shootout, resolution)
function cannotEffectPlayType(playType: AbilityPlayType | 'game', titleFunc: (suffix: string) => string, targetType: 'shootout'): RestrictionFactory<Shootout>;
function cannotEffectPlayType(playType: AbilityPlayType | 'game', titleFunc: (suffix: string) => string, targetType?: ''): RestrictionFactory<DrawCard>;
function cannotEffectPlayType(playType: AbilityPlayType | 'game', titleFunc: (suffix: string) => string, targetType: '' | 'shootout' = ''): RestrictionFactory<DrawCard | Shootout> {
    return function(controller?: RestrictionController, predicate?: ((context: RestrictionContext) => unknown) | null) {
        const title = titleFunc(controller === 'opponent' ? ' opponent' : '');
        if(targetType === 'shootout') {
            return shootoutRestrictionEffect(CannotRestriction.forAnyType(playType, predicate, controller), title);
        }
        return cardRestrictionEffect(CannotRestriction.forAnyType(playType, predicate, controller), title);
    };
}

// if specific game actions cannot be played on card (e.g. ace, discard, callout, target)
function cannotEffectType(type: string, titleFunc: (suffix: string) => string, targetType: 'shootout'): RestrictionFactory<Shootout>;
function cannotEffectType(type: string, titleFunc: (suffix: string) => string, targetType?: ''): RestrictionFactory<DrawCard>;
function cannotEffectType(type: string, titleFunc: (suffix: string) => string, targetType: '' | 'shootout' = ''): RestrictionFactory<DrawCard | Shootout> {
    return function(controller?: RestrictionController, predicate?: ((context: RestrictionContext) => unknown) | null) {
        const title = titleFunc(controller === 'opponent' ? ' opponent' : '');
        if(targetType === 'shootout') {
            return shootoutRestrictionEffect(CannotRestriction.forAnyPlayType(type, predicate, controller), title);
        }
        return cardRestrictionEffect(CannotRestriction.forAnyPlayType(type, predicate, controller), title);
    };
}

function cannotMove(viaCardEffects: boolean = false) {
    return function(controller: RestrictionController = 'any', predicate: (context: RestrictionContext) => unknown = () => true) {
        let titleSuffix = '';
        if(controller === 'opponent') {
            titleSuffix = ' opponent';
        }
        if(viaCardEffects) {
            titleSuffix += ' card effects';
        }
        return {
            title: `Cannot move ${titleSuffix !== '' ? 'by ' + titleSuffix : ''}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                context.restrictions = context.restrictions || {};
                context.restrictions![card.uuid] = [];
                context.restrictions![card.uuid].push(new CannotRestriction('moveDude', 'any', controller, (context: RestrictionContext) =>
                    (!viaCardEffects || (context.ability && context.ability.isCardAbility())) &&
                    predicate(context)
                ));
                context.restrictions![card.uuid].push(new CannotRestriction('joinPosse', 'any', controller, (context: RestrictionContext) =>
                    (!viaCardEffects || (context.ability && context.ability.isCardAbility())) &&
                    isDude(card) && card.needToMoveToJoinPosse() &&
                    predicate(context)
                ));
                context.restrictions![card.uuid].push(new CannotRestriction('sendHome', 'any', controller, (context: RestrictionContext) =>
                    (!viaCardEffects || (context.ability && context.ability.isCardAbility())) &&
                    card.getType() === 'dude' && !card.isAtHome() &&
                    predicate(context)
                ));
                context.restrictions![card.uuid].forEach(r => card.addAbilityRestriction(r));
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                context.restrictions![card.uuid].forEach(r => card.removeAbilityRestriction(r));
                delete context.restrictions![card.uuid];
            }
        };
    };
}

function cardRestrictionEffect(restrictions: Restriction, title: string) {
    return {
        title,
        apply: function(card: DrawCard) {
            card.addAbilityRestriction(restrictions);
        },
        unapply: function(card: DrawCard) {
            card.removeAbilityRestriction(restrictions);
        }
    };
}

function shootoutRestrictionEffect(restrictions: Restriction, title: string) {
    return {
        title,
        targetType: 'shootout' as const,
        apply: function(shootout: Shootout) {
            shootout.addAbilityRestriction(restrictions);
        },
        unapply: function(shootout: Shootout) {
            shootout.removeAbilityRestriction(restrictions);
        }
    };
}

function optionEffect(key: string, title: string) {
    return function(source?: OptionSource | null, condition?: OptionCondition | null) {
        return {
            title: title,
            apply: function(card: DrawCard) {
                card.options.add(key, source, condition);
            },
            unapply: function(card: DrawCard) {
                card.options.remove(key, source);
            }
        };
    };
}

function playerOptionEffect(key: string, title: string) {
    return function(source?: OptionSource | null, condition?: OptionCondition | null) {
        return {
            title: title,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.options.add(key, source, condition);
            },
            unapply: function(player: Player) {
                player.options.remove(key, source);
            }
        };
    };
}

function adjacency(type: 'adjacent' | 'prevent') {
    return function(location: AdjacencyLocation & {title?: string}, source?: unknown) {
        return {
            title: type === 'adjacent' ? `Added adjacency to ${location.title}` :
                `Prevented adjacency to ${location.title}`,
            apply: function(card: LocationCard) {
                if(card.isLocationCard()) {
                    card.addAdjacencyLocation(location, source, type);
                }
            },
            unapply: function(card: LocationCard) {
                card.removeAdjacencyLocation(location, source, type);
            }
        };
    };
}

function conditionalAdjacency(type: 'adjacent' | 'prevent') {
    return function (condition: (card: DrawCard | TownsquareCard) => unknown, source?: unknown) {
        return {
            title: type === 'adjacent' ? 'Added conditional adjacency' : 'Prevented conditional adjacency',
            apply: function(card: LocationCard, context: FactoryContext) {
                context.dynamicAdjacency = context.dynamicAdjacency || {};
                context.dynamicAdjacency![card.uuid] = findAdjacencies(context, condition);
                card.addAdjacencyLocations(context.dynamicAdjacency![card.uuid], source, type);
            },
            reapply: function(card: LocationCard, context: FactoryContext) {
                const currentAdjacency = context.dynamicAdjacency![card.uuid];
                const newAdjacency = findAdjacencies(context, condition);
                context.dynamicAdjacency![card.uuid] = newAdjacency;
                const addAdjacencies = newAdjacency.filter(location => !currentAdjacency.includes(location));
                const removeAdjacencies = currentAdjacency.filter(location => !new Set<unknown>(newAdjacency).has(location));
                card.addAdjacencyLocations(addAdjacencies, source, type);
                card.removeAdjacencyLocations(removeAdjacencies, source, type);
            },
            unapply: function(card: LocationCard, context: FactoryContext) {
                const removeAdjacencies = context.dynamicAdjacency![card.uuid];
                card.removeAdjacencyLocations(removeAdjacencies, source, type);
                delete context.dynamicAdjacency![card.uuid];
            },
            isStateDependent: true
        };
    };
}

function dynamicStatModifier(propName: DynamicStat) {
    return function(calculateOrValue: number | ((card: DrawCard, context: FactoryContext) => NumericStat), gameAction?: string) {
        const isStateDependent = (typeof calculateOrValue === 'function');
        const calculate = isStateDependent ? calculateOrValue : () => calculateOrValue;
        const propNameCapital = propName[0].toUpperCase() + propName.slice(1);
        const keys = DynamicStatKeys[propName];
        const functionName = keys.modify;
        const dynamicPropName = keys.state;

        return {
            title: `${propNameCapital} dynamically modified`,
            gameAction: gameAction || 'increase' + propNameCapital,
            apply: function(card: DrawCard, context: FactoryContext) {
                context[dynamicPropName] = context[dynamicPropName] || {};
                context[dynamicPropName]![card.uuid] = calculate(card, context) || 0;
                const value = context[dynamicPropName]![card.uuid];
                this.title = `${propNameCapital} dynamically modified: ${value > 0 ? '+' : ''}${value}`;
                card[functionName](value, true, true);
            },
            reapply: function(card: DrawCard, context: FactoryContext) {
                const currentProperty = context[dynamicPropName]![card.uuid];
                const newProperty = calculate(card, context) || 0;
                context[dynamicPropName]![card.uuid] = newProperty;
                const value = newProperty - currentProperty;
                this.title = `${propNameCapital} dynamically modified: ${newProperty > 0 ? '+' : ''}${newProperty}`;
                card[functionName](value, true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                const value = context[dynamicPropName]![card.uuid];
                this.title = `${propNameCapital} dynamically modified`;
                card[functionName](-value, false, true);
                delete context[dynamicPropName]![card.uuid];
            },
            isStateDependent
        };
    };
}

const DynamicStatKeys = {
    bullets: {modify: 'modifyBullets', state: 'dynamicBullets'},
    influence: {modify: 'modifyInfluence', state: 'dynamicInfluence'},
    value: {modify: 'modifyValue', state: 'dynamicValue'},
    production: {modify: 'modifyProduction', state: 'dynamicProduction'},
    control: {modify: 'modifyControl', state: 'dynamicControl'},
    upkeep: {modify: 'modifyUpkeep', state: 'dynamicUpkeep'}
} as const;
const Effects = {
    setAsStud: function() {
        return {
            title: 'Make Dude a Stud',
            gameAction: 'setAsStud',
            apply: function(card: DrawCard, context: StudContext) {
                if(isDude(card)) {
                    if(!context.source) {
                        context.source = { uuid: uuid.v1() };
                    }
                    card.addStudEffect(context.source.uuid, 'Stud');
                }
            },
            unapply: function(card: DrawCard, context: StudContext) {
                if(isDude(card)) {
                    card.removeStudEffect(context.source!.uuid);
                }
            }
        };
    },
    setAsDraw: function() {
        return {
            title: 'Make Dude a Draw',
            gameAction: 'setAsDraw',
            apply: function(card: DrawCard, context: StudContext) {
                if(isDude(card)) {
                    if(!context.source) {
                        context.source = { uuid: uuid.v1() };
                    }
                    card.addStudEffect(context.source.uuid, 'Draw');
                }
            },
            unapply: function(card: DrawCard, context: StudContext) {
                if(isDude(card)) {
                    card.removeStudEffect(context.source!.uuid);
                }
            }
        };
    },
    setMaxBullets: function(value: number) {
        return {
            title: `Set max Bullets to ${value}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                context.setMaxBullets = context.setMaxBullets || {};
                context.setMaxBullets![card.uuid] = card.maxBullets;
                card.maxBullets = value;
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.maxBullets = context.setMaxBullets![card.uuid];
                delete context.setMaxBullets![card.uuid];
            }
        };
    },
    setMinBullets: function(value: number) {
        return {
            title: `Set min Bullets to ${value}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                context.setMinBullets = context.setMinBullets || {};
                context.setMinBullets![card.uuid] = card.minBullets;
                card.minBullets = value;
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.minBullets = context.setMinBullets![card.uuid];
                delete context.setMinBullets![card.uuid];
            }
        };
    },
    increaseMaxCheatin: function(value: number) {
        return {
            title: `Increase Cheatin' plays by ${value}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.maxAllowedCheatin = Number(player.maxAllowedCheatin) + value;
            },
            unapply: function(player: Player) {
                player.maxAllowedCheatin = Number(player.maxAllowedCheatin) - value;
            }
        };
    },
    setMaxInfByLocation: function(value: number) {
        return {
            title: `Set max Influence in location to ${value}`,
            targetType: 'player' as const,
            apply: function(player: Player, context: FactoryContext) {
                context.setMaxInfByLocation = context.setMaxInfByLocation || {};
                context.setMaxInfByLocation![player.name] = player.maxInfByLocation;
                player.maxInfByLocation = value;
            },
            unapply: function(player: Player, context: FactoryContext) {
                player.maxInfByLocation = context.setMaxInfByLocation![player.name];
                delete context.setMaxInfByLocation![player.name];
            }
        };
    },
    determineControlByBullets: function() {
        return {
            title: 'Determine control by Bullets',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.controlDeterminator = context.controlDeterminator || {};
                context.controlDeterminator![card.uuid] = card.controlDeterminator;
                card.controlDeterminator = 'bullets';
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.controlDeterminator = context.controlDeterminator![card.uuid];
                delete context.controlDeterminator![card.uuid];
            }
        };
    },
    determineControlBySkill: function(skillName: string) {
        return {
            title: `Determine control by Skill - ${skillName}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                context.controlDeterminator = context.controlDeterminator || {};
                context.controlDeterminator![card.uuid] = card.controlDeterminator;
                card.controlDeterminator = `skill:${skillName}`;
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.controlDeterminator = context.controlDeterminator![card.uuid];
                delete context.controlDeterminator![card.uuid];
            }
        };
    },
    setSuit: function(suit: string, sourceUuid: unknown) {
        return {
            title: `Suit set to: ${suit}`,
            gameAction: 'setSuit',
            apply: function(card: DrawCard) {
                card.addSuitEffect(sourceUuid, suit);
            },
            unapply: function(card: DrawCard) {
                card.removeSuitEffect(sourceUuid);
            }
        };
    },
    setCardType: function(type: string) {
        return {
            apply: function(card: DrawCard) {
                card.setCardType(type);
            },
            unapply: function(card: DrawCard) {
                card.setCardType(undefined);
            }
        };
    },
    calloutCannotBeRefused: optionEffect('calloutCannotBeRefused', 'Callout cannot be Refused'),
    cannotRefuseCallout: optionEffect('cannotRefuseCallout', 'Cannot refuse callouts'),
    additionalCalloutRefusalDiscardCost: function(amount: number) {
        return {
            title: `Refusing this dude's callout costs ${amount} additional discard(s)`,
            apply: function(card: DudeCard) {
                card.calloutRefusalDiscardCost += amount;
            },
            unapply: function(card: DudeCard) {
                card.calloutRefusalDiscardCost -= amount;
            }
        };
    },
    cannotBePickedAsShooter: optionEffect('cannotBePickedAsShooter', 'Cannot be picked Shooter'),
    cannotInventGadgets: optionEffect('cannotInventGadgets', 'Cannot invent Gadgets'),
    cannotCastSpell: optionEffect('cannotCastSpell', 'Cannot cast some spells'),
    doesNotGetBountyOnJoin: optionEffect('doesNotGetBountyOnJoin', 'Does not get Bounty on Join'),
    doesNotUnbootAtNightfall: optionEffect('doesNotUnbootAtNightfall', 'Does not Unboot at Nightfall'),
    doesNotProvideBulletRatings: optionEffect('doesNotProvideBulletRatings', 'Does not provide Bullets'),
    doesNotReturnAfterJob: optionEffect('doesNotReturnAfterJob', 'Does not go Home after Job'),
    doesNotHaveToBeInvented: optionEffect('doesNotHaveToBeInvented', 'Does not have to be Invented'),
    restrictAttachmentsTo: function(trait: string) {
        return Effects.addKeyword(`No attachments except <i>${trait}</i>`);
    },
    modifyBullets: function(value: number) {
        return {
            title: `Bullets modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseBullets' : 'increaseBullets',
            apply: function(card: DrawCard) {
                card.modifyBullets(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyBullets(-value, false, true);
            }
        };
    },
    setBullets: function(value: number) {
        return {
            title: `Bullets set to: ${value}`,
            gameAction: (card: DrawCard) => Number(card.bullets) > value ? 'decreaseBullets' : 'increaseBullets',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.changeAmount = context.changeAmount || {};
                context.changeAmount![card.uuid] = value - Number(card.bullets);
                card.modifyBullets(context.changeAmount![card.uuid], true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.modifyBullets(context.changeAmount![card.uuid] * -1, false, true);
                delete context.changeAmount![card.uuid];
            }
        };
    },
    modifyInfluence: function(value: number) {
        return {
            title: `Influence modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseInfluence' : 'increaseInfluence',
            apply: function(card: DrawCard) {
                card.modifyInfluence(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyInfluence(-value, false, true);
            }
        };
    },
    setInfluence: function(value: number) {
        return {
            title: `Influence set to: ${value}`,
            gameAction: (card: DrawCard) => Number(card.influence) > value ? 'decreaseInfluence' : 'increaseInfluence',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.changeAmount = context.changeAmount || {};
                context.changeAmount![card.uuid] = value - Number(card.influence);
                card.modifyInfluence(context.changeAmount![card.uuid], true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.modifyInfluence(context.changeAmount![card.uuid] * -1, true);
                delete context.changeAmount![card.uuid];
            }
        };
    },
    modifyDeedInfluence: function(value: number) {
        return {
            title: `Influence for Deed control modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseInfluence' : 'increaseInfluence',
            apply: function(card: DudeCard) {
                card.modifyDeedInfluence(value, true);
            },
            unapply: function(card: DudeCard) {
                card.modifyDeedInfluence(-value, false);
            }
        };
    },
    modifyControl: function(value: number) {
        return {
            title: `Control modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseControl' : 'increaseControl',
            apply: function(card: DrawCard) {
                card.modifyControl(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyControl(-value, false, true);
            }
        };
    },
    setControl: function(value: number) {
        return {
            title: `Control set to: ${value}`,
            gameAction: (card: DrawCard) => Number(card.control) > value ? 'decreaseControl' : 'increaseControl',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.changeAmount = context.changeAmount || {};
                context.changeAmount![card.uuid] = value - card.control;
                card.modifyControl(context.changeAmount![card.uuid], true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.modifyControl(context.changeAmount![card.uuid] * -1, false, true);
                delete context.changeAmount![card.uuid];
            }
        };
    },
    modifyValue: function(value: number) {
        return {
            title: `Value modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseValue' : 'increaseValue',
            apply: function(card: DrawCard) {
                card.modifyValue(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyValue(-value, false, true);
            }
        };
    },
    setValue: function(value: number) {
        return {
            title: `Value set to: ${value}`,
            gameAction: (card: DrawCard) => Number(card.value) > value ? 'decreaseValue' : 'increaseValue',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.changeAmount = context.changeAmount || {};
                context.changeAmount![card.uuid] = value - Number(card.value);
                card.modifyValue(context.changeAmount![card.uuid], true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.modifyValue(context.changeAmount![card.uuid] * -1, true);
                delete context.changeAmount![card.uuid];
            }
        };
    },
    modifyProduction: function(value: number) {
        return {
            title: `Production modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseProduction' : 'increaseProduction',
            apply: function(card: DrawCard) {
                card.modifyProduction(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyProduction(-value, false, true);
            }
        };
    },

    setProduction: function(value: number) {
        return {
            title: `Production set to: ${value}`,
            gameAction: (card: DrawCard) => Number(card.control) > value ? 'decreaseProduction' : 'increaseProduction',
            apply: function(card: DrawCard, context: FactoryContext) {
                context.changeAmount = context.changeAmount || {};
                context.changeAmount![card.uuid] = value - Number(card.production);
                card.modifyProduction(context.changeAmount![card.uuid], true, true);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                card.modifyProduction(context.changeAmount![card.uuid] * -1, false, true);
                delete context.changeAmount![card.uuid];
            }
        };
    },

    modifyUpkeep: function(value: number) {
        return {
            title: `Upkeep modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseUpkeep' : 'increaseUpkeep',
            apply: function(card: DrawCard) {
                card.modifyUpkeep(value, true, true);
            },
            unapply: function(card: DrawCard) {
                card.modifyUpkeep(-value, false, true);
            }
        };
    },
    modifySkillRating: function(type: string, value: number) {
        return {
            title: `Skill Rating modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseSkill' + type : 'increaseSkill' + type,
            apply: function(card: DudeCard) {
                if(type === 'anySkill') {
                    card.modifySkillRating('blessed', value, true);
                    card.modifySkillRating('shaman', value, true);
                    card.modifySkillRating('huckster', value, true);
                    card.modifySkillRating('mad scientist', value, true);
                } else {
                    card.modifySkillRating(type, value, true);
                }
            },
            unapply: function(card: DudeCard) {
                if(type === 'anySkill') {
                    card.modifySkillRating('blessed', -value, true);
                    card.modifySkillRating('shaman', -value, true);
                    card.modifySkillRating('huckster', -value, true);
                    card.modifySkillRating('mad scientist', -value, true);
                } else {
                    card.modifySkillRating(type, -value, true);
                }
            }
        };
    },
    dynamicSkillRating: function(type: string, skillRatingFunc: (card: DudeCard, context: FactoryContext) => NumericStat) {
        return {
            title: `${type[0].toUpperCase() + type.slice(1)} rating modified`,
            apply: function(card: DudeCard, context: FactoryContext) {
                context.dynamicSkillRating = context.dynamicSkillRating || {};
                context.dynamicSkillRating![card.uuid] = skillRatingFunc(card, context) || 0;
                const value = context.dynamicSkillRating![card.uuid];
                this.title = `${type[0].toUpperCase() + type.slice(1)} rating dynamically modified: ${value > 0 ? '+' : ''}${value}`;
                card.modifySkillRating(type, value);
            },
            reapply: function(card: DudeCard, context: FactoryContext) {
                const currentProperty = context.dynamicSkillRating![card.uuid];
                const newProperty = skillRatingFunc(card, context) || 0;
                context.dynamicSkillRating![card.uuid] = newProperty;
                const value = newProperty - currentProperty;
                this.title = `${type[0].toUpperCase() + type.slice(1)} rating dynamically modified: ${newProperty > 0 ? '+' : ''}${newProperty}`;
                card.modifySkillRating(type, value);
            },
            unapply: function(card: DudeCard, context: FactoryContext) {
                const value = context.dynamicSkillRating![card.uuid];
                card.modifySkillRating(type, -value, false);
                this.title = `${type[0].toUpperCase() + type.slice(1)} rating dynamically modified`;
                delete context.dynamicSkillRating![card.uuid];
            },
            isStateDependent: true
        };
    },
    modifyDifficulty: function(value: number) {
        return {
            title: `Difficulty modified: ${value > 0 ? '+' : ''}${value}`,
            gameAction: value < 0 ? 'decreaseDifficulty' : 'increaseDifficulty',
            apply: function(card: SpellCard) {
                card.difficultyMod += value;
            },
            unapply: function(card: SpellCard) {
                card.difficultyMod -= value;
            }
        };
    },
    modifyPlayerControl: function(value: number) {
        return {
            title: `Player Control modified: ${value > 0 ? '+' : ''}${value}`,
            apply: function(player: Player) {
                player.control += value;
            },
            unapply: function(player: Player) {
                player.control -= value;
            }
        };
    },
    productionToBeReceivedBy: function(player: Player | (() => Player | null | undefined)) {
        const isStateDependent = (typeof player === 'function');
        return {
            title: 'Production receiver is decided dynamically',
            apply: function(card: LocationCard) {
                if(card.getType() === 'deed') {
                    if(isStateDependent) {
                        card.productionToBeReceivedBy = player();
                        if(card.productionToBeReceivedBy) {
                            this.title = `Production to be received by: ${card.productionToBeReceivedBy.name}`;
                        }
                    } else {
                        card.productionToBeReceivedBy = player;
                        this.title = `Production to be received by: ${player.name}`;
                    }
                }
            },
            unapply: function(card: LocationCard) {
                card.productionToBeReceivedBy = null;
            },
            isStateDependent
        };
    },
    additionalDynamicAdjacency: conditionalAdjacency('adjacent'),
    preventDynamicAdjacency: conditionalAdjacency('prevent'),
    additionalAdjacency: adjacency('adjacent'),
    preventAdjacency: adjacency('prevent'),
    dynamicBullets: dynamicStatModifier('bullets'),
    dynamicInfluence: dynamicStatModifier('influence'),
    dynamicValue: dynamicStatModifier('value'),
    dynamicProduction: dynamicStatModifier('production'),
    dynamicControl: dynamicStatModifier('control'),
    dynamicUpkeep: dynamicStatModifier('upkeep'),
    modifyHandSize: function(value: number) {
        return {
            title: `Hand Size modified: ${value > 0 ? '+' : ''}${value}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.handSize += value;
            },
            unapply: function(player: Player) {
                player.handSize -= value;
            }
        };
    },
    modifyNightfallDiscard: function(value: number) {
        return {
            title: `Nightfall Discard modified: ${value > 0 ? '+' : ''}${value}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.discardNumber += value;
            },
            unapply: function(player: Player) {
                player.discardNumber -= value;
            }
        };
    },
    modifyHandRankMod: function(value: number) {
        return {
            title: `Hand Rank modified: ${value > 0 ? '+' : ''}${value}`,
            targetType: 'player' as const,
            gameAction: 'modifyHandRank',
            apply: function(player: Player, context: FactoryContext) {
                player.modifyRank(value, context, true, true);
            },
            unapply: function(player: Player, context: FactoryContext) {
                player.modifyRank(-value, context, false, true);
            }
        };
    },
    dynamicHandRankMod: function(calculateOrValue: number | ((player: Player, context: FactoryContext) => NumericStat)) {
        const isStateDependent = (typeof calculateOrValue === 'function');
        const calculate = isStateDependent ? calculateOrValue : () => calculateOrValue;

        return {
            title: 'Hand Rank dynamically modified',
            gameAction: 'modifyHandRank',
            targetType: 'player' as const,
            apply: function(player: Player, context: FactoryContext) {
                context.dynamicHandRank = context.dynamicHandRank || {};
                context.dynamicHandRank![player.name] = calculate(player, context) || 0;
                const value = context.dynamicHandRank![player.name];
                this.title = `Hand Rank dynamically modified: ${value > 0 ? '+' : ''}${value}`;
                player.modifyRank(value, context, true, true);
            },
            reapply: function(player: Player, context: FactoryContext) {
                const currentProperty = context.dynamicHandRank![player.name];
                const newProperty = calculate(player, context) || 0;
                context.dynamicHandRank![player.name] = newProperty;
                const value = newProperty - currentProperty;
                this.title = `Hand Rank dynamically modified: ${newProperty > 0 ? '+' : ''}${newProperty}`;
                player.modifyRank(value, context, true, true);
            },
            unapply: function(player: Player, context: FactoryContext) {
                const value = context.dynamicHandRank![player.name];
                this.title = 'Hand Rank dynamically modified';
                player.modifyRank(-value, context, false, true);
                delete context.dynamicHandRank![player.name];
            },
            isStateDependent
        };
    },
    addKeyword: function(keyword: string) {
        return {
            title: `Keyword added: ${keyword}`,
            apply: function(card: DrawCard) {
                card.addKeyword(keyword);
            },
            unapply: function(card: DrawCard) {
                card.removeKeyword(keyword);
            }
        };
    },
    dynamicKeywords: function(keywordsFunc: (card: DrawCard, context: FactoryContext) => string[]) {
        return {
            apply: function(card: DrawCard, context: FactoryContext) {
                context.dynamicKeywords = context.dynamicKeywords || {};
                context.dynamicKeywords![card.uuid] = keywordsFunc(card, context) || [];
                for(const keyword of context.dynamicKeywords![card.uuid]) {
                    card.addKeyword(keyword);
                }
            },
            reapply: function(card: DrawCard, context: FactoryContext) {
                for(const keyword of context.dynamicKeywords![card.uuid]) {
                    card.removeKeyword(keyword);
                }
                context.dynamicKeywords![card.uuid] = keywordsFunc(card, context);
                for(const keyword of context.dynamicKeywords![card.uuid]) {
                    card.addKeyword(keyword);
                }
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                for(const keyword of context.dynamicKeywords![card.uuid]) {
                    card.removeKeyword(keyword);
                }
                delete context.dynamicKeywords![card.uuid];
            },
            isStateDependent: true
        };
    },
    removeKeyword: function(keyword: string) {
        return {
            title: `Keyword removed: ${keyword}`,
            apply: function(card: DrawCard) {
                card.removeKeyword(keyword);
            },
            unapply: function(card: DrawCard) {
                card.addKeyword(keyword);
            }
        };
    },
    addMultipleKeywords: function(keywords: string[]) {
        return {
            title: `Keywords added: ${keywords}`,
            apply: function(card: DrawCard) {
                for(const keyword of keywords) {
                    card.addKeyword(keyword);
                }
            },
            unapply: function(card: DrawCard) {
                for(const keyword of keywords) {
                    card.removeKeyword(keyword);
                }
            }
        };
    },
    addCardAction: function(properties: ActionProperties) {
        return {
            title: `Card Action added: ${properties.title}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                const action = new CardAction(context.game, card, properties);
                context.cardActionIndex = context.cardActionIndex || {};
                context.cardActionIndex![card.uuid] = card.abilities.actions.push(action) - 1;
                action.registerEvents();
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                const action = card.abilities.actions[context.cardActionIndex![card.uuid]];
                action.unregisterEvents();
                card.abilities.actions.splice(context.cardActionIndex![card.uuid], 1);
                delete context.cardActionIndex![card.uuid];
            }
        };
    },
    addSkillKfBonus: function(bonus: Parameters<DudeCard['addSkillKfBonus']>[0], source: unknown) {
        return {
            title: 'Skill or Kung Fu bonus added',
            apply: function(card: DrawCard) {
                if(isDude(card)) {
                    card.addSkillKfBonus(bonus, source);
                }
            },
            unapply: function(card: DrawCard) {
                if(isDude(card)) {
                    card.removeSkillKfBonus(source);
                }
            }
        };
    },
    blankExcludingKeywords: {
        title: 'Blank excluding Keywords',
        apply: function(card: DrawCard) {
            card.setBlank('excludingKeywords');
        },
        unapply: function(card: DrawCard) {
            card.clearBlank('excludingKeywords');
        }
    },
    fullBlank: {
        title: 'Full Blank',
        apply: function(card: DrawCard) {
            card.setBlank('full');
        },
        unapply: function(card: DrawCard) {
            card.clearBlank('full');
        }
    },
    traitBlank: {
        title: 'Trait Blank',
        apply: function(card: DrawCard) {
            card.setBlank('trait');
        },
        unapply: function(card: DrawCard) {
            card.clearBlank('trait');
        }
    },
    bulletBonusBlank: {
        title: 'Bullet Bonus Blank',
        apply: function(card: DrawCard) {
            card.setBlank('bulletBonuses');
        },
        unapply: function(card: DrawCard) {
            card.clearBlank('bulletBonuses');
        }
    },
    setActionPlacementLocation: function(location: import('./types/gameActions.js').CardLocation | null) {
        return {
            apply: function(card: DrawCard) {
                card.actionPlacementLocation = location;
            },
            unapply: function(card: DrawCard) {
                card.actionPlacementLocation = 'discard pile';
            }
        };
    },
    removeFromGame: function() {
        return {
            apply: function(card: DrawCard, context: FactoryContext) {
                context.removeFromGame = context.removeFromGame || {};
                context.removeFromGame![card.uuid] = card.location;
                card.owner.removeCardFromGame(card);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                if(card.location === 'out of game') {
                    const originalLocation = context.removeFromGame![card.uuid];
                    if(originalLocation === 'play area') {
                        card.owner.putIntoPlay(card, { isEffectExpiration: true });
                    } else {
                        card.owner.moveCard(card, originalLocation);
                    }
                    context.game.addMessage('{0} is put into play because of {1}', card, context.source);
                    delete context.removeFromGame![card.uuid];
                }
            }
        };
    },
    takeControl: function(newController: Player | (() => Player)) {
        return {
            title: `Control taken by: ${newController.name}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                const finalController = typeof newController === 'function' ? newController() : newController;
                context.originalController = context.originalController || {};
                context.originalController![card.uuid] = card.controller;
                context.game.takeControl(finalController, card);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                context.game.revertControl(card, context.originalController![card.uuid]);
                delete context.originalController![card.uuid];
            }
        };
    },
    gainText: function(configureText: (definition: CardTextDefinition<ActionProperties, Action>) => unknown) {
        const definition = new CardTextDefinition<ActionProperties, Action>();
        configureText(definition);
        return definition;
    },
    cannotBeMoved: cannotMove(false),
    cannotBeMovedViaCardEffects: cannotMove(true),
    cannotBeSentHome:
        cannotEffectType('sendHome', opponent => `Cannot be sent home${opponent ? ' by' + opponent : ''}`),
    cannotBeSentHomeByShootout:
        cannotEffect('sendHome', 'shootout', opponent => `Cannot be sent home by${opponent} shootout`),
    cannotLeaveShootout:
        cannotEffectType('removeFromPosse', () => 'Cannot leave shootout'),
    cannotBeCalledOut:
        cannotEffectType('callout', opponent => `Cannot be called out${opponent ? ' by' + opponent : ''}`),
    cannotBeAced:
        cannotEffectType('ace', opponent => `Cannot be aced${opponent ? ' by' + opponent : ''}`),
    cannotBeDiscarded:
        cannotEffectType('discard', opponent => `Cannot be discarded${opponent ? ' by' + opponent : ''}`),
    cannotBeBooted:
        cannotEffectType('boot', opponent => `Cannot be booted${opponent ? ' by' + opponent : ''}`),
    cannotIncreaseBullets:
        cannotEffectType('increaseBullets', opponent => `Cannot have bullets increased${opponent ? ' by' + opponent : ''}`),
    cannotDecreaseBullets:
        cannotEffectType('decreaseBullets', opponent => `Cannot have bullets decreased${opponent ? ' by' + opponent : ''}`),
    cannotDecreaseBulletsByShootout:
        cannotEffect('decreaseBullets', 'shootout', opponent => `Cannot have bullets decreased by${opponent} shootout`),
    cannotBeSetToDraw:
        cannotEffectType('setAsDraw', opponent => `Cannot be set to draw${opponent ? ' by' + opponent : ''}`),
    cannotBeSetToDrawByShootout:
        cannotEffect('setAsDraw', 'shootout', opponent => `Cannot be set to draw by${opponent} shootout`),
    cannotIncreaseInfluence:
        cannotEffectType('increaseInfluence', opponent => `Cannot have influence increased${opponent ? ' by' + opponent : ''}`),
    cannotDecreaseInfluence:
        cannotEffectType('decreaseInfluence', opponent => `Cannot have influence decreased${opponent ? ' by' + opponent : ''}`),
    cannotIncreaseControl:
        cannotEffectType('increaseControl', opponent => `Cannot have control increased${opponent ? ' by' + opponent : ''}`),
    cannotDecreaseControl:
        cannotEffectType('decreaseControl', opponent => `Cannot have control decreased${opponent ? ' by' + opponent : ''}`),
    cannotIncreaseProduction:
        cannotEffectType('increaseProduction', opponent => `Cannot have production increased${opponent ? ' by' + opponent : ''}`),
    cannotDecreaseProduction:
        cannotEffectType('decreaseProduction', opponent => `Cannot have production decreased${opponent ? ' by' + opponent : ''}`),
    cannotPlay: function(condition: (card: DrawCard) => unknown) {
        const restriction = (card: DrawCard, playingType: PlayingType) => String(card.getType()) === 'event' && playingType === PlayingTypes.Play && condition(card);
        return this.cannotPutIntoPlay(restriction);
    },
    cannotPutIntoPlay: function(restriction: (card: DrawCard, playingType: PlayingType) => unknown) {
        return {
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.playCardRestrictions.push(restriction);
            },
            unapply: function(player: Player) {
                player.playCardRestrictions = player.playCardRestrictions.filter(r => r !== restriction);
            }
        };
    },
    cannotSetup: function(condition: (card: DrawCard) => unknown = () => true) {
        const restriction = (card: DrawCard, playingType: PlayingType) => playingType === PlayingTypes.Setup && condition(card);
        return this.cannotPutIntoPlay(restriction);
    },
    cannotBeAffected:
        cannotEffect('any', 'any', opponent => `Cannot be affected${opponent ? ' by' + opponent : ''}`),
    cannotBeAffectedByShootout:
        cannotEffectPlayType('shootout', opponent => `Cannot be affected by${opponent} shootout`),
    cannotBeTargetedByShootout:
        cannotEffect('target', 'shootout', opponent => `Cannot be targeted by${opponent} shootout`),
    cannotBeTargeted:
        cannotEffectType('target', opponent => `Cannot be targeted${opponent ? ' by' + opponent : ''}`),
    cannotTriggerPlayerAbilities: function(restriction: (ability: unknown) => unknown = () => true) {
        return {
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.triggerRestrictions.push(restriction);
            },
            unapply: function(player: Player) {
                player.triggerRestrictions = player.triggerRestrictions.filter(r => r !== restriction);
            }
        };
    },
    cannotTriggerCardAbilities: function(abilityFunc: Parameters<BaseCard['updateAbilitiesBlanking']>[0] = () => true) {
        return {
            title: 'Cannot trigger Card abilities',
            apply: function(card: DrawCard) {
                card.updateAbilitiesBlanking(abilityFunc, true);
            },
            unapply: function(card: DrawCard) {
                card.updateAbilitiesBlanking(abilityFunc, false);
            }
        };
    },
    ignoreBulletModifiers: function(controller: RestrictionController = 'any', predicate: (context: RestrictionContext) => unknown = () => true) {
        return {
            title: `Ignores bullet modifiers${controller === 'opponent' ? ' by opponent' : ''}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                context.restrictions = context.restrictions || {};
                context.restrictions![card.uuid] = [];
                context.restrictions![card.uuid].push(new CannotRestriction('increaseBullets', 'any', controller, (context: RestrictionContext) => predicate(context)));
                context.restrictions![card.uuid].push(new CannotRestriction('decreaseBullets', 'any', controller, (context: RestrictionContext) => predicate(context)));
                context.restrictions![card.uuid].push(new CannotRestriction('setAsStud', 'any', controller, (context: RestrictionContext) => predicate(context)));
                context.restrictions![card.uuid].push(new CannotRestriction('setAsDraw', 'any', controller, (context: RestrictionContext) => predicate(context)));
                context.restrictions![card.uuid].forEach(r => card.addAbilityRestriction(r));
                card.game.updateEffectsOnCard(card, (effect: import('./types/effects.js').ManagedEffect) => effect.gameAction === 'increaseBullets' || effect.gameAction === 'decreaseBullets' ||
                    effect.gameAction === 'setAsStud' || effect.gameAction === 'setAsDraw');
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                context.restrictions![card.uuid].forEach(r => card.removeAbilityRestriction(r));
                delete context.restrictions![card.uuid];
            }
        };
    },
    cannotModifyHandRanks:
        playerOptionEffect('cannotModifyHandRanks', 'Hand ranks cannot be modified'),
    cannotIncreaseCasualties:
        playerOptionEffect('cannotIncreaseCasualties', 'Casualties cannot be increased'),
    cannotDecreaseCasualties:
        playerOptionEffect('cannotDecreaseCasualties', 'Casualties cannot be decreased'),
    cardsCannotLeaveDiscard:
        playerOptionEffect('cardsCannotLeaveDiscard', 'Cards cannot leave discard'),
    switchBulletBonuses:
        playerOptionEffect('bulletBonusesSwitched', 'Bullet bonuses are switched'),
    dudesCannotFlee:
        playerOptionEffect('dudesCannotFlee', 'Dudes cannot flee shootout'),
    onlyShooterContributes:
        playerOptionEffect('onlyShooterContributes', 'Only shooter contributes'),
    otherDudesCannotJoin:
        playerOptionEffect('otherDudesCannotJoin', 'Other dudes cannot join posse'),
    discardAllDuringNightfall:
        playerOptionEffect('discardAllDuringNightfall', 'Discard all cards during Nightfall'),
    modifyPosseStudBonus: function(amount: number) {
        return {
            title: `Stud Bonus modified: ${amount > 0 ? '+' : ''}${amount}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.modifyPosseBonus(amount, 'stud');
            },
            unapply: function(player: Player) {
                player.modifyPosseBonus(-amount, 'stud');
            }
        };
    },
    modifyPosseDrawBonus: function(amount: number) {
        return {
            title: `Draw Bonus modified: ${amount > 0 ? '+' : ''}${amount}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.modifyPosseBonus(amount, 'draw');
            },
            unapply: function(player: Player) {
                player.modifyPosseBonus(-amount, 'draw');
            }
        };
    },
    modifyPosseShooterBonus: function(amount: number) {
        return {
            title: `Shooter Bonus modified: ${amount > 0 ? '+' : ''}${amount}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.modifyPosseShooterBonus(amount);
            },
            unapply: function(player: Player) {
                player.modifyPosseShooterBonus(-amount);
            }
        };
    },
    addRedrawBonus: function(amount: number) {
        return {
            title: `Redraw Bonus modified: ${amount > 0 ? '+' : ''}${amount}`,
            targetType: 'player' as const,
            apply: function(player: Player) {
                player.redrawBonus += amount;
            },
            unapply: function(player: Player) {
                player.redrawBonus -= amount;
            }
        };
    },
    modifyLoserCasualties: function(amount: number) {
        return {
            title: `Loser Casualties modified: ${amount > 0 ? '+' : ''}${amount}`,
            targetType: 'shootout' as const,
            apply: function(shootout: Shootout) {
                shootout.loserCasualtiesMod += amount;
            },
            unapply: function(shootout: Shootout) {
                shootout.loserCasualtiesMod -= amount;
            }
        };
    },
    useInfluenceForShootout: function() {
        return {
            title: 'Stud/Draw bonus determined by Influence',
            targetType: 'shootout' as const,
            apply: function(shootout: Shootout) {
                shootout.useInfluence = true;
            },
            unapply: function(shootout: Shootout) {
                shootout.useInfluence = false;
            }
        };
    },
    addAttachmentLimit: function(limit: Parameters<DrawCard['addAttachmentLimit']>[0]) {
        return {
            title: `Limit for ${limit.keyword}: ${limit.limit}`,
            apply: function(card: DrawCard) {
                card.addAttachmentLimit(limit);
            },
            unapply: function(card: DrawCard) {
                card.removeAttachmentLimit(limit);
            }
        };
    },
    selectAsFirstCasualty:
        optionEffect('isSelectedAsFirstCasualty', 'Has to be First Casualty'),
    totemIsUnplanted:
        optionEffect('isNotPlanted', 'This Totem is not planted'),
    cannotBringDudesIntoPosse:
        cannotEffectType('joinPosse', opponent => `Cannot bring dudes to posse by${opponent}`, 'shootout'),
    cannotBringDudesIntoPosseByShootout:
        cannotEffectPlayType('shootout:join', opponent => `Cannot bring dudes to posse by${opponent} shootout`, 'shootout'),
    cannotBeChosenAsCasualty:
        optionEffect('cannotBeChosenAsCasualty', 'Cannot be chosen as Casualty'),
    cannotBeTraded:
        optionEffect('cannotBeTraded', 'Cannot be Traded'),
    cannotFlee:
        optionEffect('cannotFlee', 'Cannot Flee'),
    cannotJoinPosse:
        optionEffect('cannotJoinPosse', 'Cannot join Posse'),
    cannotMakeCallout:
        optionEffect('cannotMakeCallout', 'Cannot make Callout'),
    cannotAttachCards:
        optionEffect('cannotAttachCards', 'Cannot Attach Cards'),
    canRefuseWithoutGoingHomeBooted:
        optionEffect('canRefuseWithoutGoingHomeBooted', 'Can Refuse without going Home'),
    canMoveWithoutBooting:
        optionEffect('canMoveWithoutBooting', 'Can Move without Booting'),
    canJoinWithoutBooting:
        optionEffect('canJoinWithoutBooting', 'Can Join without Booting'),
    cannotBootToJoinFromAdjacent:
        optionEffect('cannotBootToJoinFromAdjacent', 'Cannot Join when Booting is required'),
    canJoinWithoutMoving:
        optionEffect('canJoinWithoutMoving', 'Can Join without Moving'),
    canJoinWhileBooted:
        optionEffect('canJoinWhileBooted', 'Can Join while Booted'),
    canBeInventedWithoutBooting:
        optionEffect('canBeInventedWithoutBooting', 'Can be Invented without Booting'),
    canBeCalledOutAtHome:
        optionEffect('canBeCalledOutAtHome', 'Can be Called out at Home'),
    canCallOutAdjacent:
        optionEffect('canCallOutAdjacent', 'Can Call out Adjacent Dude'),
    canUseControllerAbilities:
        optionEffect('canUseControllerAbilities', 'Can use Controller Abilities'),
    canAttachTotems:
        optionEffect('canAttachTotems', 'Can attach Totems'),
    canPerformSkillUsing: function(skillnameOrKF: string, condition: (card: DrawCard) => unknown) {
        return {
            title: `Can perform other skills using ${skillnameOrKF}`,
            apply: function(card: DrawCard, context: FactoryContext) {
                if(!isDude(card)) {
                    return;
                }
                card.skillKfConditions.push({
                    condition,
                    skillnameOrKF,
                    source: context.source
                });
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                if(!isDude(card)) {
                    return;
                }
                card.skillKfConditions = card.skillKfConditions.filter(condObj => condObj.source !== context.source);
            }
        };
    },
    canPerformTechniqueUsing: function(skillname: string, condition: (technique: DrawCard | undefined) => unknown = () => true) {
        let getKfRatingFunc: DudeCard['getKungFuRating'] | undefined;
        return {
            title: `Can perform Technique using ${skillname}`,
            apply: function(card: DudeCard) {
                getKfRatingFunc = card.getKungFuRating;
                card.getKungFuRating = technique => {
                    if(condition(technique)) {
                        return card.getSkillRating(skillname);
                    }
                };
            },
            unapply: function(card: DudeCard) {
                if(!getKfRatingFunc) {
                    throw new TypeError('Technique skill effect was not applied');
                }
                card.getKungFuRating = getKfRatingFunc;
            }
        };
    },
    canSpendGhostRock: function(allowSpendingFunc: (params: Partial<GhostRockSpend>) => boolean) {
        return {
            apply: function(card: DrawCard, context: FactoryContext) {
                const ghostrockSource = new GhostRockSource(card, allowSpendingFunc);
                context.canSpendGhostRock = context.canSpendGhostRock || {};
                context.canSpendGhostRock![card.uuid] = ghostrockSource;
                card.controller.addGhostRockSource(ghostrockSource);
            },
            unapply: function(card: DrawCard, context: FactoryContext) {
                const ghostrockSource = context.canSpendGhostRock![card.uuid];
                card.controller.removeGhostRockSource(ghostrockSource);
                delete context.canSpendGhostRock![card.uuid];
            }
        };
    },
    canPlay: function(predicate: (card: DrawCard) => boolean) {
        const playableLocation = new PlayableLocation('play', predicate);
        return {
            targetType: 'player' as const,
            apply: function(player: Player) {
                requirePlayableLocations(player).push(playableLocation);
            },
            unapply: function(player: Player) {
                player.playableLocations = requirePlayableLocations(player).filter(l => l !== playableLocation);
            }
        };
    },
    changeWeaponLimitFunction: function(weaponLimitFunc: () => ReturnType<DudeCard['checkWeaponLimit']>) {
        let savedFunc: DudeCard['checkWeaponLimit'] | undefined;
        return {
            title: 'Changes Weapon Limit',
            apply: function(card: DudeCard) {
                savedFunc = card.checkWeaponLimit;
                card.checkWeaponLimit = () => {
                    return weaponLimitFunc();
                };
            },
            unapply: function(card: DudeCard) {
                if(!savedFunc) {
                    throw new TypeError('Weapon-limit effect was not applied');
                }
                card.checkWeaponLimit = savedFunc;
            }
        };
    },
    setGritFunc: function(func: NonNullable<DudeCard['gritFunc']>) {
        return {
            title: 'Changes Grit',
            apply: function(card: DudeCard, context: FactoryContext) {
                context.setGritFunc = context.setGritFunc || {};
                context.setGritFunc![card.uuid] = card.gritFunc;
                card.gritFunc = func;
            },
            unapply: function(card: DudeCard, context: FactoryContext) {
                card.gritFunc = context.setGritFunc![card.uuid];
                delete context.setGritFunc![card.uuid];
            }
        };
    },
    reduceCost: function(properties: ReducerProperties<DrawCard, StandardPlayContext>) {
        return {
            targetType: 'player' as const,
            title: `${properties.isIncrease ? 'Increase' : 'Reduce'} cost by ${properties.amount}`,
            apply: function(player: Player, context: FactoryContext) {
                context.reducers = context.reducers || [];
                const reducer = new CostReducer(context.game, context.source, properties);
                context.reducers!.push(reducer);
                player.addCostReducer(reducer);
            },
            unapply: function(player: Player, context: FactoryContext) {
                if(context.reducers!.length > 0) {
                    for(const reducer of context.reducers!) {
                        player.removeCostReducer(reducer);
                    }
                }
            }
        };
    },
    reduceSelfCost: function(playingTypes: PlayingType | PlayingType[], amount: NonNullable<ReducerProperties<DrawCard, StandardPlayContext>['amount']>) {
        return {
            targetType: 'player' as const,
            apply: function(player: Player, context: FactoryContext) {
                context.reducers = context.reducers || [];
                const reducer = new CostReducer(context.game, context.source, {
                    playingTypes: playingTypes,
                    amount: amount,
                    match: card => card === context.source
                });
                context.reducers!.push(reducer);
                player.addCostReducer(reducer);
            },
            unapply: function(player: Player, context: FactoryContext) {
                if(context.reducers!.length > 0) {
                    for(const reducer of context.reducers!) {
                        player.removeCostReducer(reducer);
                    }
                }
            }
        };
    },
    reduceNextCardCost: function(playingTypes: PlayingType | PlayingType[], amount: number, match: ReducerMatch) {
        return this.reduceCost({
            playingTypes: playingTypes,
            amount: amount,
            match: match,
            limit: 1
        });
    },
    reduceNextPlayedCardCost: function(amount: number, match: ReducerMatch) {
        return this.reduceNextCardCost(PlayingTypes.Play, amount, match);
    },
    reduceFirstCardCostEachRound: function(amount: number, match: ReducerMatch) {
        return this.reduceCost({
            playingTypes: [PlayingTypes.Shoppin, PlayingTypes.Ability, PlayingTypes.Play],
            amount: amount,
            match: match,
            limit: 1
        });
    },
    reduceFirstPlayedCardCostEachRound: function(amount: number, match: ReducerMatch) {
        return this.reduceCost({
            playingTypes: [PlayingTypes.Shoppin, PlayingTypes.Play],
            amount: amount,
            match: match,
            limit: 1
        });
    },
    increaseCost: function(properties: ReducerProperties<DrawCard, StandardPlayContext>) {
        properties.isIncrease = true;
        return this.reduceCost(properties);
    },
    enableTownSquareControl: function() {
        return {
            title: 'Town Square can be controlled and is worth 1 control point',
            targetType: 'game' as const,
            apply: function(game: Game, context: FactoryContext) {
                game.townsquare.locationCard.controlSources.add(context.source.uuid);
            },
            unapply: function(game: Game, context: FactoryContext) {
                game.townsquare.locationCard.controlSources.delete(context.source.uuid);
            }
        };
    },
    skipPhase: function(name: EffectPhase) {
        return {
            targetType: 'game' as const,
            apply: function(game: Game) {
                game.skipPhase[name] = true;
            },
            unapply: function(game: Game) {
                game.skipPhase[name] = false;
            }
        };
    },
    lookAtTopCard: function() {
        return {
            targetType: 'player' as const,
            apply: function(player: Player, context: FactoryContext) {
                const revealFunc = (card: DrawCard, viewingPlayer: Viewer) => player.drawDeck.length > 0 &&
                    card.equals(player.drawDeck[0]) && card.controller.equals(player) && 'equals' in viewingPlayer && viewingPlayer.equals(player);
                context.lookAtTopCard = context.lookAtTopCard || {};
                context.lookAtTopCard![player.name] = revealFunc;
                context.game.cardVisibility.addRule(revealFunc);
            },
            unapply: function(player: Player, context: FactoryContext) {
                const revealFunc = context.lookAtTopCard![player.name];

                context.game.cardVisibility.removeRule(revealFunc);
                delete context.lookAtTopCard![player.name];
            }
        };
    },
    revealTopCard: function() {
        return {
            targetType: 'player' as const,
            apply: function(player: Player, context: FactoryContext) {
                const revealFunc = (card: DrawCard) => player.drawDeck.length > 0 && card.equals(player.drawDeck[0]);
                context.revealTopCard = context.revealTopCard || {};
                context.revealTopCard![player.name] = revealFunc;
                context.game.cardVisibility.addRule(revealFunc);
                requireFlags(player).add('revealTopCard');
            },
            unapply: function(player: Player, context: FactoryContext) {
                const revealFunc = context.revealTopCard![player.name];

                context.game.cardVisibility.removeRule(revealFunc);
                requireFlags(player).remove('revealTopCard');
                delete context.revealTopCard![player.name];
            }
        };
    }
};

// These guards use capabilities to avoid a BaseCard -> effects -> DudeCard runtime cycle.
function isDude(card: DrawCard): card is DudeCard {
    return card.getType() === 'dude' && 'addStudEffect' in card && 'getKungFuRating' in card;
}
function requirePlayableLocations(player: Player) {
    if(!player.playableLocations) {
        throw new TypeError('Legacy playable-location effects are not initialized');
    }
    return player.playableLocations;
}
function requireFlags(player: Player) {
    if(!player.flags) {
        throw new TypeError('Legacy player visibility flags are not initialized');
    }
    return player.flags;
}
function findAdjacencies(context: FactoryContext, condition: (card: DrawCard | TownsquareCard) => unknown) {
    return context.game.findLocations(condition).map(location => {
        if(!location) {
            throw new TypeError('Adjacency effects require locations');
        }
        return location;
    });
}
export = Effects;
