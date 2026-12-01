import {requireShootout} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');

class ThunderBoyNabbe extends DudeCard {
    static code = '18041';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: "Thunder Boy" Nabbe',
            playType: ['shootout'],
            repeatable: true,
            limit: 1,
            ifCondition: () => {
                const oppPosse = requireShootout(this.game).getPosseByPlayer(this.game.getPlayers().find(player => player === this.controller.getOpponent()));
                if(!oppPosse) {
                    return false;
                }
                return oppPosse.getDudes().some(dude => dude.isWanted());
            },
            ifFailMessage: context =>
                this.game.addMessage('{0} uses {1} but there is no opposing wanted dude',
                    context.player, this),
            message: context =>
                this.game.addMessage('{0} uses {1} to get {2} bullets and becomes a stud',
                    context.player, this, this.influence),
            handler: context => {
                const resolvedAbility = requireAbility(context);

                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.modifyBullets(Number(this.influence))
                    ]
                }));
            }
        });
    }
}

export = ThunderBoyNabbe;
