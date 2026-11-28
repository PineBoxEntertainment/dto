import DudeCard = require('../../dudecard.js');
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');

class BonesOfTheEarth extends SpellCard {
    static code = '26050';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            title: 'Trait: Bones of the Earth',
            triggerBefore: true,
            when: {
                onDudeSentHome: event => this.game.shootout && event.card.isParticipating() && event.card.gamelocation === this.gamelocation
            },
            handler: context => {
                context.replaceHandler(event => {
                    this.game.addMessage('{0} prevents {1} from being sent home from the shootout.', this, event.card);
                });
            }
        });

        this.spellAction({
            title: 'Shootout: Bones of the Earth',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    targetController: 'any',
                    match: card => card instanceof DudeCard && card.isParticipating() && !card.hasKeyword('shaman'),
                    effect: ability.effects.modifyBullets(-1)
                }));
            }
        });
    }
}

export = BonesOfTheEarth;
