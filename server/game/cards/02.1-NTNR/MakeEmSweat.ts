import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class MakeEmSweat extends ActionCard {
    static code = '02018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Reduce a dude\'s bullets',
            playType: 'shootout',
            cost: ability.costs.boot(card => isDudeCard(card) &&
                card.isParticipating() && card.controller === this.controller &&
                !card.booted),
            target: {
                activePromptTitle: 'Choose dude to reduce bullets',
                cardCondition: { location: 'play area', participating: true },
                cardType: 'dude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-Number(requireDude(context.costs.boot).bullets))
                }));
                if (Number(chosenTarget.bullets) <= 0 && !chosenTarget.booted) {
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and boots {2} to reduce {3}\'s bullets by {4} and boot {3}', context.player, this, context.costs.boot, chosenTarget, Number(requireDude(context.costs.boot).bullets));
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} and boots {2} to reduce {3}\'s bullets by {4}', context.player, this, context.costs.boot, chosenTarget, Number(requireDude(context.costs.boot).bullets));
                }
            }
        });
    }
}
export = MakeEmSweat;
