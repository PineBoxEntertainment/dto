import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import CardEntersPlayTracker = require('../../EventTrackers/CardEntersPlayTracker.js');
import type DrawCard = require('../../drawcard.js');
class TelegraphOffice extends DeedCard {
    static code = '01080';
    declare tracker: CardEntersPlayTracker<DrawCard>;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.tracker = CardEntersPlayTracker.forPhase<DrawCard>(this.game, event => isDudeCard(event.card));
        this.action({
            title: 'Telegraph Office',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude brought into play',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (this.tracker.events.some(event => event.card === card))
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to gain {2} GR based on {3}\'s influence', context.player, this, chosenTarget.influence, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.modifyGhostRock(Number(chosenTarget.influence));
            }
        });
    }
}
export = TelegraphOffice;
