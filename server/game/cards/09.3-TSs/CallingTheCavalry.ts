import type Player = require('../../player.js');
import { requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class CallingTheCavalry extends ActionCard {
    static code = '17018';
    setupCardAbilities() {
        this.action({
            title: 'Calling the Cavalry',
            playType: ['shootout'],
            message: context => this.game.addMessage('{0} uses {1} to give both players +1 hand rank for each Horse in their posse', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const eventHandler = () => {
                    this.lastingEffect(resolvedAbility, ability => ({
                        until: {
                            onPlayWindowClosed: event => event.playWindow.name === 'shootout resolution',
                            onShootoutRoundFinished: () => true
                        },
                        condition: () => this.game.shootout,
                        match: this.game.getPlayers(),
                        effect: ability.effects.dynamicHandRankMod(player => this.getNumberOfMountsForPlayer(player))
                    }), context.causedByPlayType);
                };
                this.game.onceConditional('onPlayWindowOpened', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.playWindow.name === 'shootout resolution'
                }, eventHandler);
                const modifyHandRankEventHandler = () => {
                    this.game.getPlayers().forEach(player => {
                        const numOfMounts = this.getNumberOfMountsForPlayer(player);
                        if(numOfMounts > 0 && player.modifyRank(numOfMounts, context)) {
                            this.game.addMessage('{0}\'s hand rank is increased by {1} thanks to {2}; Current hand rank is {3}', player, this, player.getTotalRank());
                        }
                    });
                };
                this.game.onceConditional('onPlayWindowClosed', { condition: event => event.playWindow.name === 'shootout resolution' }, modifyHandRankEventHandler);
                this.game.once('onShootoutPhaseFinished', () => this.game.removeListener('onPlayWindowOpened', modifyHandRankEventHandler));
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller === context.player && card.isParticipating()),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedCard,
                            effect: ability.effects.setAsStud()
                        }));
                        this.game.addMessage('{0} uses {1} to set {2} as stud', player, this, selectedCard);
                        return true;
                    }
                });
            }
        });
    }
    getNumberOfMountsForPlayer(player: Player) {
        const playerPosse = requireShootout(this.game).getPosseByPlayer(player);
        if(playerPosse) {
            return playerPosse.getDudes(dude => dude.hasHorse()).length;
        }
        return 0;
    }
}
export = CallingTheCavalry;
