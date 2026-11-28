import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class JohnnyBrocklehurst extends DudeCard {
    static code = '19017';
    private abilityContext?: DudeScriptContext;
    entersPlay() {
        super.entersPlay();
        this.game.addAlert('warning', '{0}\'s React ability has to be used as a regular Noon ability ' +
            'that is triggered from the menu', this);
    }
    setupCardAbilities() {
        this.action({
            title: 'Johnny Brocklehurst',
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', condition: card => isDudeCard(card) && (!this.game.shootout || card.isParticipating()) },
                cardType: ['dude']
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Raise or lower the influence?',
                        buttons: [
                            {
                                text: 'Raise by one',
                                method: 'raise'
                            },
                            {
                                text: 'Lower by one',
                                method: 'lower'
                            }
                        ]
                    },
                    source: this
                });
                this.game.makePlayOutOfOrder(context.player, this);
            }
        });
    }
    raise(player: Player) {
        this.applyInfEffect(player, 1);
        return true;
    }
    lower(player: Player) {
        this.applyInfEffect(player, -1);
        return true;
    }
    applyInfEffect(player: Player, amount: number) {
        let text = '+1';
        if(amount < 0) {
            text = '-1';
        }
        const eventHandler = (event: import('../../types/gameEvents.js').GameEvent<'onAbilityResolutionStarted'>) => {
            this.lastingEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                until: {
                    onAbilityResolutionFinished: resolvedEvent => event.ability === resolvedEvent.ability
                },
                match: requireContext(this.abilityContext).target,
                effect: ability.effects.modifyInfluence(amount)
            }), requireContext(this.abilityContext).causedByPlayType);
            this.game.addMessage('{0}\'s dude {1} get {2} influence due to the {3} ability', requireContext(this.abilityContext).target.controller, requireContext(this.abilityContext).target, text, this);
        };
        this.game.onceConditional('onAbilityResolutionStarted', {
            condition: event => event.context.player === requireContext(this.abilityContext).player && event.ability.isAction()
        }, eventHandler);
        this.game.addMessage('{0} uses {1} to give {2} {3} influence for the duration of next play', player, this, requireContext(this.abilityContext).target, text);
    }
}
export = JohnnyBrocklehurst;
