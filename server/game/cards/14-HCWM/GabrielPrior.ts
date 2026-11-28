import type { CardScriptEvent } from '../../types/gameEvents.js';
import DudeCard = require('../../dudecard.js');
class GabrielPrior extends DudeCard {
    static code = '22007';
    setupCardAbilities() {
        this.traitReaction<CardScriptEvent<'onCardPulled'>>({
            triggerBefore: true,
            when: {
                onCardPulled: event => event.props.pullingDude && event.props.source &&
                    this.equals(event.props.pullingDude) &&
                    event.props.source.hasKeyword('miracle')
            },
            handler: context => {
                const saveEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    if (event.value) {
                        event.value += this.getSkillBonus();
                    }
                    else {
                        event.value = this.getSkillBonus();
                    }
                    saveEventHandler(event);
                });
            }
        });
    }
    getSkillBonus() {
        return this.game.getDudesAtLocation(this.gamelocation).filter(dude => dude.controller.equals(this.controller) && !dude.equals(this)).length;
    }
}
export = GabrielPrior;
