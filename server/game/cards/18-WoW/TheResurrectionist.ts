import { requireCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class TheResurrectionist extends DudeCard {
    static code = '26012';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Return an Abomination to your deck', when: { onCardEntersPlay: event => event.card === this },
            target: { activePromptTitle: 'Choose an Abomination in Boot Hill', cardType: 'dude', cardCondition: { location: 'dead pile', controller: 'current', condition: card => card.hasKeyword('Abomination') } },
            handler: context => this.game.resolveGameAction(GameActions.shuffleIntoDeck({ cards: requireCard(context.target) }), context)
        });
    }
}
export = TheResurrectionist;
