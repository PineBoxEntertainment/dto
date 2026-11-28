import { requireAbility } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class JadeKingStance extends TechniqueCard {
    static code = '20051';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Noon: Jade King Stance',
            playType: ['noon'],
            actionContext: { gameAction: 'unboot' },
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.unbootCard({ card: context.kfDude }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, context.kfDude);
                });
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: context.kfDude,
                    effect: [
                        ability.effects.modifyBullets(2),
                        ability.effects.modifySkillRating('kung fu', 2),
                        ability.effects.cannotBeMoved()
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give {2} +2 bullets, +2 kung fu and they cannot move', context.player, this, context.kfDude);
            },
        });
    }
}
export = JadeKingStance;
