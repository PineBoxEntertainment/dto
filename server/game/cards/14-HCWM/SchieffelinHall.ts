import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class SchieffelinHall extends DeedCard {
    static code = '22037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.game.shootout && this.game.shootout.shootoutLocation.uuid === this.gamelocation,
            match: this.game.shootout ?? undefined,
            effect: ability.effects.useInfluenceForShootout()
        });
    }
}
export = SchieffelinHall;
