import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class MagicalDistraction extends ActionCard {
    static code = '01131';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Magical Distraction',
            playType: ['cheatin resolution'],
            cost: ability.costs.discardFromPlay(card => card.location === 'play area' &&
                card.getType() === 'spell' &&
                !!card.parent &&
                card.parent.controller === this.controller &&
                card.parent.isParticipating()),
            handler: context => {
                context.player.pull((pulledCard, pulledValue) => {
                    const currentRank = context.player.getTotalRank();
                    if(context.player.modifyRank(Number(pulledValue) - currentRank, context)) {
                        this.game.addMessage('{0} uses {1} to set their draw hand rank to {2}', context.player, this, context.player.getTotalRank());
                    }
                }, true, { context });
            }
        });
    }
}
export = MagicalDistraction;
