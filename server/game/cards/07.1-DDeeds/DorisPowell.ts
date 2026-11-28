import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class DorisPowell extends DudeCard {
    static code = '11012';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onRoundEnded: () => this.location === 'play area',
                onDudeEnteredLocation: event => event.card === this && event.gameLocation.isHome(this.controller)
            },
            handler: () => this.removeAllControl()
        });
        this.traitReaction({
            when: {
                onDudeEnteredLocation: event => event.card === this && !event.gameLocation.isOutOfTown() &&
                    !event.options.needToBoot && event.options.moveType && event.gameLocation.isDeed()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                if (this.control < 3) {
                    this.untilEndOfRound(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.modifyControl(1)
                    }));
                    this.game.addMessage('{0} gives CP to {1} as she moved to in-town deed without booting', context.player, this);
                }
            }
        });
    }
}
export = DorisPowell;
