import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Unprepared extends ActionCard {
    static code = '01134';
    setupCardAbilities() {
        this.action({
            title: 'Unprepared',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to catch {2} with their pants down', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-1),
                        ability.effects.cannotTriggerCardAbilities(ability => !ability.isTraitAbility())
                    ]
                }));
                if (chosenTarget.attachments.length > 0) {
                    context.player.bootCards(chosenTarget.attachments, context);
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget.attachments,
                        effect: [
                            ability.effects.blankExcludingKeywords,
                            ability.effects.bulletBonusBlank,
                            ability.effects.cannotTriggerCardAbilities()
                        ]
                    }));
                }
            }
        });
    }
}
export = Unprepared;
