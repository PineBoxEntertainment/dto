import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class BonesOfTheEarth extends SpellCard {
    static code = '26050';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({ targetController: 'any', condition: () => this.game.shootout?.gamelocation === this.gamelocation,
            match: card => isDudeCard(card) && card.isParticipating(), effect: ability.effects.cannotBeSentHome() });
        this.spellAction({ title: 'Shootout: Weaken non-Shamans', playType: 'shootout', cost: ability.costs.bootSelf(), difficulty: 6,
            onSuccess: context => this.applyAbilityEffect(requireAbility(context), ability => ({ targetController: 'any',
                match: requireShootout(this.game).getParticipants().filter(dude => !dude.hasKeyword('Shaman')), effect: ability.effects.modifyBullets(-1) }))
        });
    }
}
export = BonesOfTheEarth;
