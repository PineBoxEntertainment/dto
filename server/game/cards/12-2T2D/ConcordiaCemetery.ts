import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class ConcordiaCemetery extends DeedCard {
    static code = '20033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onCardAced'>>({
            title: 'React: Concordia Cemetery',
            triggerBefore: true,
            when: {
                onCardAced: event => isDudeCard(event.card) &&
                    event.card.controller !== this.controller &&
                    event.card.isParticipating() &&
                    !event.card.isToken()
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.modifyProduction(1);
                let addControlText = '';
                if (Number(requireDude(context.event.card).getGrit(context)) >= 11) {
                    this.modifyControl(1);
                    addControlText += ' and +1 permanent CP';
                }
                this.game.addMessage('{0} uses {1} to give it +1 permanent production{2}', context.player, this, addControlText);
            }
        });
    }
}
export = ConcordiaCemetery;
