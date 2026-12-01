import { requireBoardCard, requireCard, requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class OnTheLam extends ActionCard {
    static code = '26053';

    setupCardAbilities() {
        this.action({
            title: 'On The Lam',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude.',
                cardCondition: {
                    location: 'play area',
                    controller: 'any'
                },
                cardType: 'dude'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.addBounty({ card: requireDude(context.target) }), context);
                this.game.promptForLocation(requireCard(context.target).controller, {
                    activePromptTitle: 'Choose a location to move ' + requireBoardCard(context.target).title + ' to from On The Lam.',
                    waitingPromptTitle: 'Waiting for opponent to choose destination.',
                    cardCondition: {
                        location: 'play area'
                    },
                    onSelect: (player, location) => {
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: requireDude(context.target),
                            targetUuid: requireBoardCard(location).uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to bounty {2}, and then {3} moves {2} to {4}',
                            this.controller, this, context.target, requireCard(context.target).controller, location);
                        return true;
                    }
                });
            }
        });
    }
}

export = OnTheLam;
