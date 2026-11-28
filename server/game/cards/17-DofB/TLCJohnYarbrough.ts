import { requireCard, requireAbility } from '../../types/cardScripts.js';
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class TLCJohnYarbrough extends DudeCard {
    static code = '25025';
    setupCardAbilities() {
        this.action({
            title: 'Discard sidekick or a horse',
            playType: ['noon', 'shootout'],
            target: {
                activePromptTitle: 'Select Horse or Sidekick to discard',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card.hasOneOfKeywords(['horse', 'sidekick']) &&
                        (!this.game.shootout || card.isParticipating())
                },
                cardType: ['goods', 'spell'],
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: [
                            ability.effects.modifyBullets(1),
                            ability.effects.modifyInfluence(1),
                            ability.effects.setAsStud()
                        ]
                    }));
                    if (this.controller.equals(chosenTarget.controller)) {
                        this.untilEndOfPhase(resolvedAbility, ability => ({
                            match: this,
                            effect: ability.effects.modifyUpkeep(-1 * Number(this.upkeep))
                        }), PhaseNames.Upkeep);
                        this.game.addMessage('{0} uses {1} to discard {2}, give {1} +1 bullets, +1 influence and reduce his upkeep to 0', context.player, this, chosenTarget);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to discard {2} and give {1} +1 bullets and +1 influence', context.player, this, chosenTarget);
                    }
                });
            }
        });
    }
}
export = TLCJohnYarbrough;
