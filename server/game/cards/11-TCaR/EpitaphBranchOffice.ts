import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class EpitaphBranchOffice extends DeedCard {
    static code = '19022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Epitaph Branch Office',
            cost: ability.costs.bootSelf(),
            when: {
                onSundownAfterVictoryCheck: () => this.controller.cardsInPlay.some(card => isDudeCard(card) &&
                    card.control === 0 && Number(card.influence) >= 1 && card.isInOpponentsHome())
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => isDudeCard(card) && (card.controller === context.player && card.control === 0 &&
                        Number(card.influence) >= 1 && card.isInOpponentsHome()),
                    cardType: 'dude',
                    multiSelect: false,
                    numCards: 1,
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        selectedCard.modifyControl(1);
                        this.game.addMessage('{0} uses {1} to give {2} +1 permanent CP', player, this, selectedCard);
                        return true;
                    },
                    source: this
                });
            }
            // The reaction-level source property was ignored by the engine.
        });
    }
}
export = EpitaphBranchOffice;
