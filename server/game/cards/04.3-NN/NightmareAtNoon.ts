import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
class NightmareAtNoon extends ActionCard {
    static code = '08021';
    setupCardAbilities() {
        this.action({
            title: 'Nightmare At Noon',
            playType: ['shootout'],
            message: context => this.game.addMessage('{0} uses {1} to give one posse -1 bullets and make all dudes with 0 or 1 bullets draws.', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    targetController: 'opponent',
                    match: card => isDudeCard(card) && card.isOpposing(context.player),
                    effect: [
                        ability.effects.modifyBullets(-1)
                    ]
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    targetController: 'any',
                    match: card => isDudeCard(card) && card.isParticipating() && Number(card.bullets) < 2,
                    effect: [
                        ability.effects.setAsDraw()
                    ]
                }));
            }
        });
    }
}
export = NightmareAtNoon;
