import { requireDude, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class LeychaaiYoungheart extends DudeCard {
    static code = '21014';
    setupCardAbilities() {
        this.action({
            title: 'Noon/Shootout: Leychaa\'i Youngheart',
            playType: ['noon', 'shootout'],
            targets: {
                sidekick: {
                    activePromptTitle: 'Choose Sidekick to move',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => card.hasKeyword('sidekick') &&
                            !card.hasKeyword('spirit') &&
                            card.isNearby(this.gamelocation)
                    }
                },
                targetDude: {
                    activePromptTitle: 'Choose Dude to receive Sidekick',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                    },
                    cardType: ['dude']
                }
            },
            handler: context => {
                const originalParent = requireCard(context.targets.getTarget('sidekick')).parent;
                context.player.attach(requireCard(context.targets.getTarget('sidekick')), requireDude(context.targets.getTarget('targetDude')), 'ability', () => this.game.addMessage('{0} uses {1} to move {2} from {3} to {4}', context.player, this, requireCard(context.targets.getTarget('sidekick')), originalParent, requireDude(context.targets.getTarget('targetDude'))));
            }
        });
    }
}
export = LeychaaiYoungheart;
