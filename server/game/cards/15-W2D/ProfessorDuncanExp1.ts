import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ProfessorDuncanExp1 extends DudeCard {
    static code = '23015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.locationCard &&
                this.locationCard.hasAttachmentWithKeywords(['totem']),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.reaction({
            title: 'React: "Professor" Duncan (Exp.1)',
            when: {
                onCardEntersPlay: event => event.card.getType() === 'spell' &&
                    event.card.hasKeyword('totem') &&
                    event.card.gamelocation === this.gamelocation &&
                    ['shoppin', 'ability'].some(type => type === event.playingType) &&
                    !this.locationCard.hasAttachment(att => att !== event.card && att.title === event.card.title)
            },
            message: context => this.game.addMessage('{0} uses {1} to draw a card', context.player, this),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = ProfessorDuncanExp1;
