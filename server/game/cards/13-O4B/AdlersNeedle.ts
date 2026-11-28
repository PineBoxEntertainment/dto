import { requireOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class AdlersNeedle extends GoodsCard {
    static code = '21046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Adler\'s Needle',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: false,
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.promptForYesNo(requireOpponent(context.player), {
                    title: `Do you want ${chosenTarget.title} to join posse?`,
                    onYes: () => {
                        this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
                        });
                    },
                    onNo: player => {
                        requireDude(this.parent).modifyControl(1);
                        this.game.addMessage('{0} uses {1} and attempts to bring {2} into posse, but {3} decides not to, ' +
                            'therefore {4} gains 1 CP', context.player, this, chosenTarget, player, this.parent);
                        if (Number(requireDude(this.parent).getGrit(context)) > Number(chosenTarget.getGrit(context))) {
                            this.untilEndOfRound(resolvedAbility, ability => ({
                                condition: () => !chosenTarget.isAtHome(),
                                match: chosenTarget,
                                effect: ability.effects.modifyInfluence(-1)
                            }));
                            this.game.addMessage('{0} uses {1} to give {2} -1 influence while not at home because {3} decided ' +
                                'not to join {2} to posse', context.player, this, chosenTarget, player);
                        }
                    },
                    source: this
                });
            }
        });
    }
}
export = AdlersNeedle;
