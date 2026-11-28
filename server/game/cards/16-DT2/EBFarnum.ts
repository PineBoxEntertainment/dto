import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type { EngineCardData } from '../../types/physicalCards.js';
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import ShoppinCardAction = require('../../PlayActions/ShoppinCardAction.js');
class EBFarnum extends DudeCard {
    static code = '24038';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.game.on('onAbilityResolutionStarted', event => {
            const player = this.game.getPlayers().find(player => player === event.context.player);
            if (player && event.ability instanceof EBShoppinAction && player.getFaction() === Factions.Entrepreneurs &&
                event.context.source === this && event.ability.playTypePlayed() === 'shoppin') {
                const shoppinAbility = event.ability;
                this.game.promptForSelect(player, {
                    activePromptTitle: 'Select dudes to boot',
                    waitingPromptTitle: 'Waiting for opponent to select dudes',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === event.context.player &&
                        !card.booted),
                    cardType: 'dude',
                    gameAction: 'boot',
                    numCards: 0,
                    multiSelect: true,
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireDude);
                        player.bootCards(selectedCards, event.context, bootedCards => {
                            shoppinAbility.reduceAmount = bootedCards.reduce((agg, card) => agg + Number(card.influence), 0);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
    setupCardAbilities() {
        this.action({
            title: 'Noon: E.B.Farnum',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: ['decreaseInfluence']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} -1 influence', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyInfluence(-1)
                }));
            }
        });
    }
    getPlayActions(type?: string) {
        if (type === 'shoppin') {
            return [new EBShoppinAction()];
        }
        return super.getPlayActions();
    }
}
class EBShoppinAction extends ShoppinCardAction {
    canPayCosts() {
        return true;
    }
}
export = EBFarnum;
