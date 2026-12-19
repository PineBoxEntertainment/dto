import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
import PhaseNames = require('../../Constants/PhaseNames.js');

class SundayBest extends GoodsCard {
    static code = '26037';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.game.currentPhase === PhaseNames.Production,
            effect: ability.effects.modifyInfluence(3)
        });
        this.reaction({
            title: 'Sunday Best',
            when: { onPhaseStarted: event => event.phase === PhaseNames.Production },
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select where this dude should move to.',
                cardType: ['deed', 'outfit', 'townsquare'],
                cardCondition: card => card.isLocationCard() && this.isAdjacent(card.uuid)
            },
            handler: context => {
                const dude = requireDude(this.parent);
                const destination = requireBoardCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({card: dude, targetUuid: destination.uuid}), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to {3}.', context.player, this, dude, destination);
                });
            }
        });
    }
}

export = SundayBest;
