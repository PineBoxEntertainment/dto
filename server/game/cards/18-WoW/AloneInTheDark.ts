import { requireAbility, requireCard, requireDude, requireOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');

class AloneInTheDark extends SpellCard {
    static code = '26046';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Alone in the Dark',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a target.',
                waitingPromptTitle: 'Waiting for opponent to select a dude.',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => card.isParticipating()
                },
                cardType: 'dude'
            },
            difficulty: context => (requireDude(context.target).getGrit(context) ?? 0),
            onSuccess: context => {
                // TODO: This is a bit of a hack; right now just checking if >1 dude.  Need to check if all dudes were affected and undo.
                if((requireShootout(this.game).getPosseByPlayer(requireOpponent(this.controller))?.getDudes().length ?? 0) > 1) {
                    this.applyAbilityEffect(requireAbility(context), ability => ({
                        match: requireCard(context.target),
                        effect: ability.effects.doesNotProvideBulletRatings()
                    }));
                    this.lastingEffect(requireAbility(context), ability => ({
                        until: {
                            onShootoutRoundFinished: () => true
                        },
                        match: requireCard(context.target),
                        effect: ability.effects.cannotBeChosenAsCasualty()
                    }));
                    this.game.addMessage('{0} uses {1}, removing {2}\'s bullet contribution and making them immune to casualties.',
                        context.player, this, context.target);
                } else {
                    this.game.addMessage('{0} uses {1}, but its effect is cancelled since all opposing dudes are affected.',
                        context.player, this);
                }
            }
        });
    }
}

export = AloneInTheDark;
