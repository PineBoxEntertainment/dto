import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class RedRiverRoulette extends DeedCard {
    static code = '22032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Red River Roulette',
            playType: ['resolution'],
            cost: ability.costs.bootSelf(),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                if (!context.player.isCheatin()) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose a dude',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.controller === context.player &&
                            card.gamelocation === this.gamelocation),
                        cardType: 'dude',
                        gameAction: 'boot',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.getPlayers().forEach(player => this.game.resolveGameAction(GameActions.decreaseCasualties({ player: player }), context));
                                this.game.addMessage('{0} uses {1} and boots {2} to prevent all casualties', player, this, selectedCard);
                            });
                            return true;
                        }
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} but it does not have any effect because they do not have a legal hand', context.player, this);
                }
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    condition: () => true,
                    match: card => isDudeCard(card) && card.isParticipating(),
                    effect: ability.effects.cannotFlee()
                }));
                const eventHandler = () => {
                    this.game.getPlayers().forEach(player => this.game.resolveGameAction(GameActions.increaseCasualties({
                        player: player,
                        amount: player.casualties
                    }), context));
                };
                const currentShootoutRound = requireShootout(this.game).round;
                this.game.onceConditional('onShootoutCasualtiesStepStarted', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.shootoutRound === currentShootoutRound + 1
                }, eventHandler);
            }
        });
    }
}
export = RedRiverRoulette;
