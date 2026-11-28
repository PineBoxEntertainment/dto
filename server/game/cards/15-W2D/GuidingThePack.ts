import { findOpponent, requireOpponent, requireCard, requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class GuidingThePack extends SpellCard {
    static code = '23045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Guiding the Pack',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                const thisPosse = requireShootout(this.game).getPosseByPlayer(context.player);
                const oppPosse = requireShootout(this.game).getPosseByPlayer(findOpponent(context.player));
                if (thisPosse && oppPosse && thisPosse.getDudes().length > oppPosse.getDudes().length) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose a card to boot',
                        cardCondition: card => card.isParticipating() &&
                            card.controller !== context.player,
                        gameAction: 'boot',
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to boot {2}', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this
                    });
                }
                if (Number(context.totalPullValue) - 4 >= Number(context.difficulty)) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose your dude',
                        cardCondition: card => isDudeCard(card) && (card.isParticipating() &&
                            card.controller === context.player),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: selectedCard,
                                effect: ability.effects.modifyBullets(1)
                            }));
                            this.game.addMessage('{0} uses {1} to give {2} +1 bullets', player, this, selectedCard);
                            return true;
                        },
                        source: this
                    });
                }
            },
        });
    }
}
export = GuidingThePack;
