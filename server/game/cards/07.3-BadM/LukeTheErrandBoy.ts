import DrawCard = require('../../drawcard.js');
import { requireDude, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class LukeTheErrandBoy extends DudeCard {
    static code = '13007';
    setupCardAbilities() {
        this.action({
            title: 'Noon/Shootout: Luke, the Errand Boy',
            playType: ['noon', 'shootout'],
            targets: {
                tGadget: {
                    activePromptTitle: 'Choose Gadget to move',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => card instanceof DrawCard && card.isGadget() && card.parent &&
                            isDudeCard(card.parent) &&
                            card.isNearby(this.gamelocation)
                    }
                },
                tDude: {
                    activePromptTitle: 'Choose Dude to receive Gadget',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                    },
                    cardType: ['dude']
                }
            },
            handler: context => {
                const originalParent = requireCard(context.targets.getTarget('tGadget')).parent;
                context.player.attach(requireCard(context.targets.getTarget('tGadget')), requireDude(context.targets.getTarget('tDude')), 'ability', () => this.game.addMessage('{0} uses {1} to move {2} from {3} to {4}', context.player, this, requireCard(context.targets.getTarget('tGadget')), originalParent, requireDude(context.targets.getTarget('tDude'))));
            }
        });
    }
}
export = LukeTheErrandBoy;
