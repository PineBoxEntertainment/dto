import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class YouHadOneJob extends ActionCard {
    static code = '19042';
    private abilityContext?: DudeScriptContext;
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Change Bullet Type',
            playType: 'shootout',
            target: {
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && (card.isWanted() && card.bounty >= 3 && card.isParticipating())
                },
                cardType: 'dude'
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Change to stud or draw?',
                        buttons: [
                            {
                                text: 'Stud',
                                method: 'stud'
                            },
                            {
                                text: 'Draw',
                                method: 'draw'
                            }
                        ]
                    },
                    source: this
                });
            }
        });
        this.action({
            title: 'Resolution: Reduce Casualties',
            playType: 'resolution',
            handler: context => {
                this.game.getPlayers().forEach(p => {
                    if (!p.isCheatin()) {
                        this.game.promptForYesNo(p, {
                            title: 'Reduce your casualties by 2?',
                            onYes: player => {
                                this.game.resolveGameAction(GameActions.decreaseCasualties({
                                    player: player,
                                    amount: 2
                                }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} to reduce their casualties by 2', player, this);
                                });
                            }
                        });
                    }
                });
            },
        });
    }
    stud(player: Player) {
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: ability.effects.setAsStud()
        }));
        this.game.addMessage('{0} uses {1} to make {2} a stud', player, this, requireContext(this.abilityContext).target);
        return true;
    }
    draw(player: Player) {
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: ability.effects.setAsDraw()
        }));
        this.game.addMessage('{0} uses {1} to make {2} a draw', player, this, requireContext(this.abilityContext).target);
        return true;
    }
}
export = YouHadOneJob;
