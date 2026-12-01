import {isDudeCard} from '../../types/physicalCards.js';
import {requireDude} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');

class NickelNightInn extends DeedCard {
    static code = '18022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Boot a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude to boot',
                waitingPromptTitle: 'Waiting for opponent to choose a dude',
                // The legacy target-level location option was ignored.
                cardCondition: {
                    booted: false,
                    condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation || card.isAdjacent(this.gamelocation)) && Number(card.value) <= 3)
                },
                cardType: 'dude',
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);

                this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);

                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}

export = NickelNightInn;
