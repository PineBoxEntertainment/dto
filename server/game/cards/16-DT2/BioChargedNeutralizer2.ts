import { requireDude, requireAbility, requirePull } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class BioChargedNeutralizer2 extends GoodsCard {
    static code = '24176';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.cannotBeTraded(),
                ability.effects.cannotBeAffected('opponent', context => context.ability && context.ability.isCardAbility())
            ]
        });
        this.action({
            title: 'Bio-Charged Neutralizer',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.pull()
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                if (requirePull(context).pulledSuit.toLowerCase() === 'clubs') {
                    this.game.resolveGameAction(GameActions.discardCard({ card: this }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to pull {2} and has to discard it because it is a club', context.player, this, requirePull(context).pulledCard);
                    });
                }
                else {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select a dude for trade',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            !card.equals(this.parent) &&
                            card.controller === this.controller &&
                            card.gamelocation === this.gamelocation),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            player.attach(this, selectedCard, 'ability', () => {
                                this.game.addMessage('{0} uses {1} to attach it to {2}', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = BioChargedNeutralizer2;
