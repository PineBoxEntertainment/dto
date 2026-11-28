import { requireCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class TheArsenal extends OutfitCard {
    static code = '05002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: The Arsenal',
            playType: ['noon'],
            repeatable: true,
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.parent &&
                card.controller === this.owner &&
                (card.isGadget() || card.isSpell())),
            message: context => this.game.addMessage('{0} uses {1} to call out {2}', context.player, this, context.target),
            handler: context => {
                const paidCard = requireCard(context.costs.boot);
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select dude to Call Out',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => card.location === 'play area' &&
                        card.controller !== context.player &&
                        isDudeCard(card) &&
                        card.gamelocation === paidCard.gamelocation &&
                        (card.isWanted() || !card.booted),
                    cardType: 'dude',
                    gameAction: 'callout',
                    onSelect: (player, callee) => {
                        const selectedCallee = requireDude(callee);
                        this.game.resolveGameAction(GameActions.callOut({ caller: requireDude(paidCard.parent), callee: selectedCallee }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to have {2} call out {3}', player, this, requireDude(paidCard.parent), selectedCallee);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = TheArsenal;
