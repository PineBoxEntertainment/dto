import DudeCard = require('../../dudecard.js');
import { requireAbility, requireDudes } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');

class StrengthOfFellowship extends SpellCard {
    static code = '26048';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Strength of Fellowship',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dudes to make studs.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DudeCard && card.isParticipating() && !card.booted
                },
                cardType: 'dude',
                multiSelect: true,
                numCards: 0
            },
            difficulty: 8,
            onSuccess: context => {
                const studDudes: DudeCard[] = [];
                const action = GameActions.simultaneously(
                    requireDudes(context.target).map(card => GameActions.bootCard({ card: card }).thenExecute(() => {
                        studDudes.push(card);
                    }))
                );
                this.game.resolveGameAction(action, context).thenExecute(() => {
                    this.applyAbilityEffect(requireAbility(context), ability => ({
                        match: studDudes,
                        effect: ability.effects.setAsStud()
                    }));
                    this.game.addMessage('{0} uses {1} to make {2} a stud(s).', context.player, this, studDudes);
                });
            }
        });
    }
}

export = StrengthOfFellowship;
