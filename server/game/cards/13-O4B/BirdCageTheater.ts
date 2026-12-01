import { requireCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class BirdCageTheater extends DeedCard {
    static code = '21041';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Bird Cage Theater',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => isDudeCard(card) && (card.control > 0) },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to lead a job to reduce {2}\'s CP to 0', context.player, this, chosenTarget);
            },
            onSuccess: (job) => {
                requireCard(job.mark).modifyControl(-Number(requireCard(job.mark).control));
                this.modifyControl(1);
                this.modifyProduction(1);
                this.game.addMessage('{0} uses {1} to reduce {2}\'s CP to 0 and {1} gains a permanent +1 CP and +1 production', this.controller, this, job.mark);
            }
        });
    }
}
export = BirdCageTheater;
