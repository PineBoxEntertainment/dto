import { requireDude, findOpponent } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ViveneGoldsun extends DudeCard {
    static code = '22012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachment(att => att.getType() === 'goods' && att.hasKeyword('mystical')),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.action({
            title: 'Shootout: Vivene Goldsun',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromPlay<ScriptContext>((card, context) => card.parent === this &&
                    card.getType() === 'goods' &&
                    card.hasKeyword('mystical') &&
                    this.isUsefulMystical(card, context))
            ],
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: (card, context) => {
                        const maxValue = this.attachments.reduce<number>((maxValue, att) => {
                            if (att.getType() !== 'goods' || !att.hasKeyword('mystical')) {
                                return maxValue;
                            }
                            return Number(att.value) > maxValue ? Number(att.value) : maxValue;
                        }, 0);
                        return Number(card.getGrit(context)) < maxValue;
                    }
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and discards {2} to send {3} home booted', context.player, this, context.costs.discardFromPlay, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
            }
        });
    }
    isUsefulMystical(card: DrawCard, context: Pick<ScriptContext, 'target'>) {
        if (!this.game.shootout) {
            return false;
        }
        if (context.target) {
            return Number(card.value) > Number(requireDude(context.target).getGrit(context));
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
        if (!oppPosse) {
            return false;
        }
        const minGrit = oppPosse.getDudes().reduce((min, dude) => Number(dude.getGrit(context)) < min ? Number(dude.getGrit(context)) : min, 999);
        return Number(card.value) > minGrit;
    }
}
export = ViveneGoldsun;
