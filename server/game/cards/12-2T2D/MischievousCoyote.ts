import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class MischievousCoyote extends SpellCard {
    static code = '20048';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Mischievous Coyote',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            condition: () => this.hasOneDrawAndStud(),
            difficulty: 9,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.game.addMessage('{0} uses {1} to switch draw and stud bullet bonuses', context.player, this);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: context.player,
                    effect: ability.effects.switchBulletBonuses()
                }));
            },
        });
    }
    hasOneDrawAndStud() {
        if (!this.game.shootout) {
            return false;
        }
        const posse = this.game.shootout.getPosseByPlayer(this.controller);
        if (!posse) {
            return false;
        }
        const drawDudes = posse.getDudes(dude => dude.isDraw() && !dude.isToken());
        const studDudes = posse.getDudes(dude => dude.isStud() && !dude.isToken());
        return drawDudes.length > 0 && studDudes.length > 0;
    }
}
export = MischievousCoyote;
