import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class TheResurrectionist extends DudeCard {
    static code = '26012';
    setupCardAbilities() {
        this.reaction({
            title: 'The Resuurrectionist',
            when: { onCardEntersPlay: event => event.card === this },
            target: {
                activePromptTitle: 'Choose an Abomination in Boot Hill',
                cardCondition: {
                    location: 'dead pile',
                    controller: 'current',
                    condition: card => card.hasKeyword('abomination')
                },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1} to shuffle {2} from their Boot Hill into their deck.', context.player, this, context.target),
            handler: context => {
                this.game.resolveGameAction(GameActions.shuffleIntoDeck({ cards: requireCard(context.target) }));
            }
        });
    }
}

export = TheResurrectionist;
