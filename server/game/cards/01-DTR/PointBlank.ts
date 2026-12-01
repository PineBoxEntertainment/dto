import { requireOpponent } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class PointBlank extends ActionCard {
    static code = '01142';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Point Blank',
            playType: 'resolution',
            choosePlayer: false,
            cost: [
                ability.costs.boot(card => isDudeCard(card) &&
                    card.isStud() &&
                    card.isParticipating())
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(requireOpponent(context.player), context, {
                    activePromptTitle: 'Select a dude to ace',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.controller &&
                        card.isParticipating() &&
                        Number(card.bullets) < Number(requireDude(context.costs.boot).bullets)),
                    cardType: 'dude',
                    gameAction: 'ace',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.aceCard({ card: selectedCard }), context);
                        this.game.addMessage('{0} uses {1} to boot {2}, forcing {3} to ace {4}', this.controller, this, context.costs.boot, player, selectedCard);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = PointBlank;
