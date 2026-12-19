import { requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class GetBehindMeSatan extends SpellCard {
    static code = '17016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Get Behind Me, Satan!',
            playType: 'resolution',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                const blessedRating = Number(requireDude(this.parent).getSkillRating('blessed'));
                this.game.resolveGameAction(GameActions.decreaseCasualties({
                    player: context.player,
                    amount: blessedRating
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to reduce casualties by {2}', context.player, this, blessedRating);
                });
                const opponentPosse = requireShootout(this.game).getPosseByPlayer(requireOpponent(context.player));
                if(opponentPosse && opponentPosse.findInPosse(dude => dude.hasKeyword('abomination'))) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select an abomination',
                        waitingPromptTitle: 'Waiting for opponent to select an abomination',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.controller !== this.controller &&
                            card.isParticipating() &&
                            card.hasKeyword('abomination')),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            const eventHandler = () => this.lastingEffect(resolvedAbility, ability => ({
                                until: {
                                    onShootoutRoundFinished: () => true
                                },
                                match: selectedCard,
                                effect: ability.effects.doesNotProvideBulletRatings()
                            }));
                            this.game.addMessage('{0} uses {1} to prevent {2} from contributing to draw and stud ratings', context.player, this, selectedCard);
                            this.game.once('onShootoutRoundStarted', eventHandler);
                            this.game.once('onShootoutPhaseFinished', () => this.game.removeListener('onShootoutRoundStarted', eventHandler));
                            return true;
                        }
                    });
                }
            }
        });
    }
}
export = GetBehindMeSatan;
