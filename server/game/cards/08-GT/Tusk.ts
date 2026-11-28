import type { EventAbility } from '../../types/gameEvents.js';
import { requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import GoodsCard = require('../../goodscard.js');
class Tusk extends GoodsCard {
    static code = '14024';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.registerEvents<Tusk>(['onAbilityTargetsResolution']);
    }
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardEntersPlay: event => event.card === this
            },
            message: context => this.game.addMessage('{0} draws a card thanks to {1}', context.player, this),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
    onAbilityTargetsResolution(targetResEvent: {
        player: Player;
        ability: NonNullable<Parameters<GoodsCard['lastingEffect']>[0]> & Pick<EventAbility, 'isCardAbility'>;
    }) {
        if (!targetResEvent.ability.isCardAbility() || targetResEvent.player !== this.controller.getOpponent() ||
            this.isFullBlank() || this.isTraitBlank()) {
            return;
        }
        this.lastingEffect(targetResEvent.ability, ability => ({
            until: {
                onCardAbilityResolved: event => event.ability === targetResEvent.ability
            },
            match: requireDude(this.parent),
            effect: ability.effects.modifyValue(5)
        }));
    }
}
export = Tusk;
