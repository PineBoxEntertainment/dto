import { requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');

class Chastise extends SpellCard {
    static code = '26047';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Chastise',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude to chastise.',
                waitingPromptTitle: 'Waiting for opponent to select a dude.',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => card.isWanted() && card.isNearby(requireDude(this.parent).gamelocation)
                },
                cardType: 'dude'
            },
            difficulty: 9,
            onSuccess: (context) => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: requireCard(context.target),
                    effect: [
                        ability.effects.modifyBullets(-1),
                        ability.effects.modifyInfluence(-1)
                    ]
                }));
                this.game.addMessage('{0} uses {1} to chastise {2}, who gets -1 influence and -1 bullets', context.player, this, context.target);
            }
        });
    }
}

export = Chastise;
