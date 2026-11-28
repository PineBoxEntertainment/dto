import { requireDude, requireCards } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class FiftyfourCardPickup extends SpellCard {
    static code = '25044';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Boot opposing dude',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude to boot',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            difficulty: 7,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                });
            },
        });
        this.spellAction({
            title: 'Boot two opposing cards',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose 2 cards to boot',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
                gameAction: 'boot',
                numCards: 2,
                multiSelect: true
            },
            difficulty: 11,
            onSuccess: (context) => {
                const chosenTarget = requireCards(context.target);
                context.player.bootCards(chosenTarget, context, cards => {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, cards);
                });
            },
        });
    }
}
export = FiftyfourCardPickup;
