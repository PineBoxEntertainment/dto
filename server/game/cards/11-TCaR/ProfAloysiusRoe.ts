import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ProfAloysiusRoe extends DudeCard {
    static code = '19014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.addKeyword('gadget'),
                ability.effects.cannotInventGadgets()
            ]
        });
        this.reaction<CardScriptEvent<'onCardPulled'>>({
            title: 'Prof. Aloysius Roe',
            triggerBefore: true,
            when: {
                onCardPulled: event => event.props.pullingDude && event.props.source &&
                    event.props.pullingDude.gamelocation === this.gamelocation &&
                    event.props.source.hasKeyword('gadget')
            },
            message: context => this.game.addMessage('{0} uses {1} to increase the {2}\'s pull by {3}', context.player, this, context.event.props.pullingDude, this.getSkillRating('mad scientist')),
            handler: context => {
                const saveEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    if (event.value) {
                        event.value = Number(event.value) + Number(this.getSkillRating('mad scientist'));
                    }
                    else {
                        event.value = this.getSkillRating('mad scientist');
                    }
                    saveEventHandler(event);
                });
            }
        });
    }
}
export = ProfAloysiusRoe;
