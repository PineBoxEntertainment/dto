import { findOpponent, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class CarterRichardson extends DudeCard {
    static code = '21036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.playAction({
            title: 'Carter Richardson: shootout',
            playType: 'shootout',
            cost: ability.costs.payReduceableGRCost(),
            condition: () => Boolean(this.isWantedDudeOpposing()),
            message: context => this.game.addMessage('{0} plays {1} into your posse', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.putIntoPlay({
                    card: this,
                    player: context.player,
                    params: {
                        playingType: 'ability',
                        context: context
                    }
                }), context).thenExecute(() => this.game.resolveGameAction(GameActions.joinPosse({ card: this }), context));
            }
        });
        this.action({
            title: 'Carter Richardson: noon',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: dude => isDudeCard(dude) && (this.isDudeWithHighestBounty(dude))
                },
                cardType: ['dude']
            },
            actionContext: { card: this, gameAction: 'moveDude' },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to move {1} to {2}\'s location', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: chosenTarget.gamelocation
                }), context);
            }
        });
    }
    isWantedDudeOpposing() {
        if (!this.game.shootout) {
            return false;
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
        return oppPosse && oppPosse.getDudes(dude => dude.isWanted()).length;
    }
    isDudeWithHighestBounty(dude: DudeCard) {
        const wantedOpponentDudes = this.game.getDudesInPlay().filter(dude => dude.isWanted());
        const highestBounty = wantedOpponentDudes.reduce((highestBounty, dude) => {
            return Math.max(dude.bounty, highestBounty);
        }, 0);
        return wantedOpponentDudes.filter(dude => dude.bounty === highestBounty).includes(dude);
    }
}
export = CarterRichardson;
