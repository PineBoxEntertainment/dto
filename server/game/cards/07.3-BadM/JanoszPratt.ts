import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
import StandardActions = require('../../PlayActions/StandardActions.js');
class JanoszPratt extends DudeCard {
    static code = '13005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Janosz Pratt',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a Weapon',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    allKeywords: ['gadget', 'weapon']
                }
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onJanoszPrattFinished: () => true
                    },
                    match: chosenTarget,
                    targetLocation: 'discard pile',
                    effect: ability.effects.canBeInventedWithoutBooting()
                }));
                this.game.once('onRoundEnded', () => {
                    if (chosenTarget.location === 'play area') {
                        this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} discards {1} at the end of a turn because it was invented by {2}', context.player, chosenTarget, this);
                        });
                    }
                });
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: `Choose dude to wield ${chosenTarget.title}`,
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        participating: true
                    },
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            scientist: this,
                            targetParent: selectedDude,
                            reduceAmount: 2
                        }), player, chosenTarget);
                        return true;
                    },
                    source: this,
                    context
                });
                this.game.queueSimpleStep(() => {
                    this.game.raiseEvent('onJanoszPrattFinished');
                });
            }
        });
    }
}
export = JanoszPratt;
