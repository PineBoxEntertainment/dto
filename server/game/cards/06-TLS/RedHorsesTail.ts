import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class RedHorsesTail extends SpellCard {
    static code = '10032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Boot a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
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
                this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
        });
        this.spellAction({
            title: 'Shootout: Send Dude Home Booted',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.getGrit(context));
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                requireShootout(this.game).sendHome(chosenTarget, context)
                    .thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget));
            },
        });
    }
}
export = RedHorsesTail;
