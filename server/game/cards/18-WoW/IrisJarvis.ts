import { requireAbility, requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class IrisJarvis extends DudeCard {
    static code = '26018';
    setupCardAbilities() {
        this.action({
            title: 'Iris Jarvis',
            playType: 'resolution',
            target: {
                activePromptTitle: 'Select an opposing wanted dude to boot.',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => this.isParticipating() && card instanceof DudeCard && !card.booted && card.bounty > 0 },
                cardType: 'dude'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(context.target) }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}.', context.player, this, context.target);
                });
                if(requireCard(context.target).controller.isCheatin()) {
                    requireAbility(context).selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select an opposing card to boot.',
                        waitingPromptTitle: 'Waiting for opponent to select card.',
                        cardCondition: card => card instanceof DudeCard && card.isParticipating() && card.location === 'play area',
                        source: this,
                        onSelect: (player, card) => {
                            this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(card) }), context);
                            this.game.addMessage('{0} uses {1} to boot {2}.', player, this, card);
                            return true;
                        }
                    });
                }
            }
        });
    }
}

export = IrisJarvis;
