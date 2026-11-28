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
            handler: context => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where this dude should move to.',
                    waitingPromptTitle: 'Waiting for opponent to use Sunday Best.',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(this.gamelocation)
                    },
                    cardType: ['location', 'townsquare'],
                    onSelect: (player, location) => {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: requireDude(this.parent),
                            targetUuid: requireBoardCard(location).uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}.', player, this, this.parent, location);
                        return true;
                    }
                });
            }
        });
    }
}

export = SundayBest;
