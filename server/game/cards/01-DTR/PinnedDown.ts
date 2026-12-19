import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import type { GameEvent } from '../../types/gameEvents.js';
class PinnedDown extends ActionCard {
    static code = '01124';
    setupCardAbilities() {
        this.action({
            title: 'Pinned Down',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to suppress {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.selectAsFirstCasualty(this)
                    ]
                }));
                const eventHandler = (event: GameEvent<'onShooterPicked'>) => {
                    if(event.card === chosenTarget) {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: chosenTarget,
                            effect: [
                                ability.effects.modifyBullets(-3)
                            ]
                        }), context.causedByPlayType);
                    }
                };
                this.game.on('onShooterPicked', eventHandler);
                this.game.once('onShootoutPhaseFinished', () => this.game.removeListener('onShooterPicked', eventHandler));
            }
        });
    }
}
export = PinnedDown;
