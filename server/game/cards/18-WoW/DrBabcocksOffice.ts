import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DeedCard = require('../../deedcard.js');
class DrBabcocksOffice extends DeedCard {
    static code = '26032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onCardDiscarded'>>({ title: 'React: Return a casualty to hand', triggerBefore: true, cost: ability.costs.bootSelf(),
            when: { onCardDiscarded: event => isDudeCard(event.card) && event.card.controller === this.controller && event.isCasualty && event.originalLocation === 'play area' },
            handler: context => {
                if(!GameActions.returnCardToHand({ card: requireDude(context.event.card) }).allow(context)) {
                    return;
                }
                context.replaceHandler(event => {
                    const dude = requireDude(event.card);
                    if(dude.bounty) {
                        dude.collectBounty(dude.controller.getOpponent());
                    }
                    this.game.queueSimpleStep(() => {
                        this.game.resolveGameAction(GameActions.returnCardToHand({ card: dude }), context);
                    });
                });
            }
        });
    }
}
export = DrBabcocksOffice;
