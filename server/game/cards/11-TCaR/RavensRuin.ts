import { requireCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class RavensRuin extends SpellCard {
    static code = '19036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ type: 'deed' });
        this.spellAction({
            title: 'Noon: Raven\'s Ruin',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude to move',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation !== this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            difficulty: 8,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: this.gamelocation
                }), context);
                const totemLocationCard = requireCard(this.locationCard);
                if (!totemLocationCard) {
                    this.game.addAlert('danger', 'No location card available when using {0} by {1}', this, context.player);
                    return;
                }
                if (totemLocationCard.owner !== context.player && Number(totemLocationCard.control) > 0) {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to boot ${totemLocationCard.title}?`,
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.bootCard({
                                card: totemLocationCard
                            }), context).thenExecute(() => {
                                player.modifyGhostRock(1);
                                this.game.addMessage('{0} uses {1} and boots {2} to gain 1 GR', context.player, this, totemLocationCard);
                            });
                        },
                        source: this
                    });
                }
                this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, chosenTarget, totemLocationCard);
            },
        });
    }
}
export = RavensRuin;
