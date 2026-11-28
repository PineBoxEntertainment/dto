import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ParalysisMark extends SpellCard {
    static code = '02016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Paralysis Mark',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude to paralyze',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: { condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation) },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.value);
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.game.addMessage('{0} uses {1} to paralyze {2}', context.player, this, chosenTarget);
            },
        });
    }
}
export = ParalysisMark;
