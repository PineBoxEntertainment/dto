import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class EagleWomanThatAllLookAt extends DudeCard {
    static code = '24064';
    declare private useDefaultReducer: boolean;
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.useDefaultReducer = true;
        this.game.on('onAbilityResolutionStarted', event => {
            if ('playType' in event.ability && event.ability.playType === 'shoppin' && event.context && event.context.source === this) {
                this.game.promptForSelect(this.controller, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller &&
                        this.costCanBePaid(card)),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.useDefaultReducer = false;
                        this.lastingEffect(event.ability, ability => ({
                            location: 'any',
                            until: {
                                onAbilityResolutionFinished: () => true
                            },
                            condition: () => this.controller.getFaction() === Factions.FirstPeoples,
                            effect: ability.effects.reduceSelfCost('any', () => Number(selectedDude.influence))
                        }));
                        this.game.promptForYesNo(player, {
                            title: `Do you want to move to ${this.game.findLocation(selectedDude.gamelocation)?.locationCard.title}?`,
                            onYes: () => {
                                if ('properties' in event.ability && typeof event.ability.properties === 'object' && event.ability.properties !== null) {
                                    Reflect.set(event.ability.properties, 'target', selectedDude.gamelocation);
                                }
                            },
                            source: this
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
    leavesPlay() {
        super.leavesPlay();
        this.useDefaultReducer = true;
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.useDefaultReducer && this.controller.getFaction() === Factions.FirstPeoples,
            effect: ability.effects.reduceSelfCost('any', () => this.getHighestInfluence())
        });
        this.persistentEffect({
            condition: () => true,
            match: card => card.location === 'play area' &&
                card.controller.equals(this.controller) &&
                isDudeCard(card) && card.hasKeyword('shaman'),
            effect: ability.effects.addCardAction({
                title: 'Noon/Shootout: Move Eagle Woman here',
                playType: ['noon', 'shootout'],
                cost: ability.costs.boot((card, context) => card.location === 'play area' &&
                    card.getType() === 'spell' && card.hasKeyword('Spirit') &&
                    card.gamelocation === context.source.gamelocation),
                handler: context => {
                    if (this.game.shootout) {
                        this.game.resolveGameAction(GameActions.joinPosse({ card: this }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to their location and join posse', context.player, context.source, this);
                        });
                    }
                    else {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: this,
                            targetUuid: context.source.gamelocation
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to their location', context.player, context.source, this);
                        });
                    }
                }
            })
        });
    }
    getHighestInfluence() {
        return this.controller.cardsInPlay.filter(card => isDudeCard(card)).
            reduce((maxInfluence, dude) => Number(dude.influence) > maxInfluence ? Number(dude.influence) : maxInfluence, 0);
    }
    costCanBePaid(card: DudeCard) {
        return this.controller.getSpendableGhostRock() + Number(card.influence) >= Number(this.cost);
    }
}
export = EagleWomanThatAllLookAt;
