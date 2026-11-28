import { requireContext, requireAbility, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class BassReeves extends DudeCard {
    static code = '24077';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.LawDogs,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfWantedDudes())
        });
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && this.controller.getOpponent().isCheatin()
            },
            handler: context => {
                if (context.player.modifyRank(1, context)) {
                    this.game.addMessage('{0}\'s rank is increased by 1 thanks to the {1}; Current rank is {2}', context.player, this, context.player.getTotalRank());
                }
            }
        });
        this.action({
            title: 'Bass Reeves',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude to callout',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: true,
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: { or: ['boot', 'callout'] }
            },
            ifCondition: () => !this.booted,
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but it does not have any effect because {1} is booted', context.player, this),
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Boot or Call Out?',
                        buttons: [
                            {
                                text: 'Boot',
                                method: 'bassBoot',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('boot', this.abilityContext)
                            },
                            {
                                text: 'Call Out',
                                method: 'bassCallout',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('callout', this.abilityContext)
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    bassBoot(player: Player) {
        this.game.resolveGameAction(GameActions.bootCard({ card: requireContext(this.abilityContext).target }), requireContext(this.abilityContext)).thenExecute(() => {
            this.game.addMessage('{0} uses {1} to boot {2}', player, this, requireContext(this.abilityContext).target);
        });
        return true;
    }
    bassCallout(player: Player) {
        this.lastingEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            until: {
                onDudeAcceptedCallOut: () => true,
                onCardCallOutFinished: () => true
            },
            match: this,
            effect: ability.effects.canCallOutAdjacent()
        }));
        let eventHandler = (event: import('../../types/gameEvents.js').CardScriptEvent<'onDudeAcceptedCallOut'>) => {
            this.game.resolveGameAction(GameActions.moveDude({
                card: event.caller,
                targetUuid: event.callee.gamelocation,
                options: { needToBoot: true }
            }), requireContext(this.abilityContext)).thenExecute(() => {
                this.game.addMessage('{0} moves {1} to {2}\'s location because they accepted the callout', requireContext(this.abilityContext).player, event.caller, event.callee);
            });
        };
        this.game.once('onDudeAcceptedCallOut', eventHandler);
        this.game.once('onCardCallOutFinished', () => {
            this.game.removeListener('onDudeAcceptedCallOut', eventHandler);
        });
        this.game.resolveGameAction(GameActions.callOut({
            caller: this,
            callee: requireContext(this.abilityContext).target
        }), requireContext(this.abilityContext)).thenExecute(() => {
            this.game.addMessage('{0} uses {1} to call out {2}', player, this, requireContext(this.abilityContext).target);
        });
        return true;
    }
    getNumOfWantedDudes() {
        return this.controller.getOpponent().cardsInPlay.reduce((num, card) => {
            if (isDudeCard(card) && card.isWanted()) {
                return num + 1;
            }
            return num;
        }, 0);
    }
}
export = BassReeves;
