import { requireContext, requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import TechniqueCard = require('../../techniquecard.js');
class RabbitsDeception extends TechniqueCard {
    static code = '10035';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Rabbit\'s Deception',
            playType: ['shootout'],
            actionContext: { gameAction: ['sendHome', 'boot'] },
            combo: context => {
                const oppPosse = requireShootout(this.game).getPosseByPlayer(requireOpponent(context.player));
                return requireContext(oppPosse).getDudes(dude => dude.isStud()).length > 0;
            },
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                const wasBooted = context.kfDude.booted;
                requireShootout(this.game).sendHome(context.kfDude, context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, context.kfDude);
                });
                if (!wasBooted) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select a dude to send home booted',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.controller !== this.controller && card.isParticipating()),
                        cardType: 'dude',
                        gameAction: ['sendHome', 'boot'],
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            requireShootout(this.game).sendHome(selectedCard, context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to send {2} home booted because {3} was not booted', player, this, selectedCard, context.kfDude);
                            });
                            return true;
                        }
                    });
                }
            },
        });
    }
}
export = RabbitsDeception;
