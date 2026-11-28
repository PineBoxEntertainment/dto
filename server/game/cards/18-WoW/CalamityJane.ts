import { requireAbility, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class CalamityJane extends DudeCard {
    static code = '26027';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Calamity Jane',
            playType: 'shootout',
            repeatable: true,
            limit: 1,
            cost: ability.costs.discardFromHand(card => card.getType() === 'action'),
            target: {
                activePromptTitle: 'Select a dude who has Jane in their eyes.',
                cardCondition: {
                    location: 'play area',
                    participating: true,
                    controller: 'opponent'
                },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1}, discarding {2} to give {3} -2 bullets.',
                    context.player, this, context.costs.discardFromPlay, context.target),
            handler: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: requireCard(context.target),
                    effect: ability.effects.modifyBullets(-2)
                }));
            }
        });
    }
}

export = CalamityJane;
