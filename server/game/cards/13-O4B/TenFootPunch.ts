import { requireCards, findOpponent, requireCard, requireAbility, requireShootout } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class TenFootPunch extends TechniqueCard {
    static code = '21052';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Shootout: Ten-Foot Punch',
            playType: ['shootout:join'],
            actionContext: { gameAction: 'joinPosse' },
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.joinPosse({ card: context.kfDude }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: context.kfDude,
                        effect: ability.effects.modifySkillRating('kung fu', 1)
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} +1 Kung Fu rating and join them to posse', context.player, this, context.kfDude);
                });
                const oppPosse = requireShootout(this.game).getPosseByPlayer(findOpponent(context.player));
                if (oppPosse && oppPosse.findInPosse(dude => Number(dude.bullets) <= Number(context.kfDude.getKungFuRating()))) {
                    this.game.resolveGameAction(GameActions.revealTopCards({
                        context,
                        player: context.player,
                        amount: 5,
                        properties: {
                            activePromptTitle: 'Select card to put to hand',
                            selectCondition: card => card instanceof TechniqueCard &&
                                !card.isTaoTechnique(),
                            onSelect: (player, cards) => {
                                if (!Array.isArray(cards)) {
                                    throw new TypeError('This selection requires a card collection');
                                }
                                const selectedCards = cards.map(requireCard);
                                player.moveCardWithContext(selectedCards[0], 'hand', context);
                            }
                        }
                    }), context).thenExecute(event => {
                        let cardsToDiscard = event.topCards;
                        if (event.selectedCards) {
                            this.game.addMessage('{0} chooses {1} from cards revealed by {2} ' +
                                'to put into their hand and discards rest', context.player, event.selectedCards, this);
                            cardsToDiscard = cardsToDiscard.filter(card => !requireCards(event.selectedCards).includes(card));
                        }
                        else {
                            this.game.addMessage('{0} discards cards revealed by {1}', context.player, this);
                        }
                        context.player.discardCards(cardsToDiscard, () => true, {}, context);
                    });
                }
            }
        });
    }
}
export = TenFootPunch;
