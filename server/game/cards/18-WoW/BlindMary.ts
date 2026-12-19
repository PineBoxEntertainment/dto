import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class BlindMary extends DudeCard {
    static code = '26026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({ condition: () => this.attachments.some(card => card.isGadget() && card.hasKeyword('Sidekick')), match: this, effect: ability.effects.setAsStud() });
        this.action({ title: 'Shootout: Boot a Gadget', playType: 'shootout', cost: ability.costs.boot(card => card.parent === this && card.isGadget()),
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({ match: this, effect: ability.effects.modifyBullets(1) }))
        });
    }
}
export = BlindMary;
