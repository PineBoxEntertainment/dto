import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class GhostDancers extends DudeCard {
    static code = '25013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.canAttachTotems(),
                ability.effects.addAttachmentLimit({ keyword: 'totem', limit: 1 })
            ]
        });
        this.persistentEffect({
            targetController: 'any',
            condition: () => !this.isAtDeed(),
            match: card => card.parent && card.parent.equals(this) && card.isTotem(),
            effect: ability.effects.totemIsUnplanted()
        });
        this.action({
            title: 'Ghost Dancers',
            playType: ['noon'],
            condition: () => this.location === 'play area' &&
                this.isInControlledLocation() &&
                this.getGameLocation()?.getDudes(dude => dude.hasKeyword('shaman') && !dude.booted).length,
            target: {
                activePromptTitle: 'Choose Totem to attach',
                cardCondition: { location: 'hand', controller: 'current', condition: card => card.isTotem() },
                cardType: ['spell']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.attach(chosenTarget, this, 'ability', () => this.game.addMessage('{0} uses {1} to attach {2} to them', context.player, this, chosenTarget));
            }
        });
    }
}
export = GhostDancers;
