import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class LaQuema extends GoodsCard {
    static code = '07012';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesBullets: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.modifyValue(3)
        });
        this.persistentEffect({
            condition: () => this.parent && this.parent.hasAttachmentWithKeywords(['weapon', 'melee']),
            match: this,
            effect: ability.effects.modifyBullets(1)
        });
        this.action({
            title: 'La Quema',
            playType: ['shootout:join'],
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(this.parent) }), context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.controller &&
                        card.isParticipating()),
                    cardType: 'dude',
                    gameAction: 'boot',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to have {2} join posse and boot {3}', player, this, this.parent, selectedCard);
                        });
                        return true;
                    },
                    onCancel: player => {
                        this.game.addMessage('{0} uses {1} to have {2} join posse', player, this, this.parent);
                    }
                });
            }
        });
    }
}
export = LaQuema;
