import { requireDude, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
class MyHorseDontLikeYaEither extends ActionCard {
    static code = '26054';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Noon: My Horse Don\'t Like Ya, Either', playType: 'noon',
            cost: ability.costs.boot<import('../../types/cardScripts.js').ScriptContext>((card, context) => card.hasKeyword('Horse') && card.controller === this.controller && isDudeCard(card.parent) && card.parent.controller === this.controller &&
                (!context.target || (card.parent.gamelocation === requireDude(context.target).gamelocation && Number(requireDude(context.target).value) < Number(card.value)))),
            target: { activePromptTitle: 'Choose a dude for your rider to call out', cardType: 'dude', gameAction: 'callout',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => isDudeCard(card) && this.controller.cardsInPlay.some(horse =>
                    horse.hasKeyword('Horse') && !horse.booted && isDudeCard(horse.parent) && horse.parent.controller === this.controller && horse.parent.gamelocation === card.gamelocation && Number(card.value) < Number(horse.value)) } },
            handler: context => {
                const horse = requireCard(context.costs.boot); this.game.resolveGameAction(GameActions.callOut({ caller: requireDude(horse.parent), callee: requireDude(context.target) }), context);
            }
        });
    }
}
export = MyHorseDontLikeYaEither;
