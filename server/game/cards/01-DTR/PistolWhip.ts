import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class PistolWhip extends ActionCard {
    static code = '01119';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Pistol Whip',
            playType: ['shootout'],
            cost: ability.costs.boot(card => isDudeCard(card) &&
                card.isParticipating()),
            target: {
                activePromptTitle: 'Select dude to whip',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const shootout = requireShootout(this.game);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.costs.boot),
                    effect: ability.effects.modifyBullets(-1)
                }));
                shootout.sendHome(chosenTarget, context);
            }
        });
    }
}
export = PistolWhip;
