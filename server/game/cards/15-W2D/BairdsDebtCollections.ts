import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class BairdsDebtCollections extends DeedCard {
    static code = '23033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onCardEntersPlay: event => !this.equals(event.card) && event.card.getType() === 'deed' &&
                    ['shoppin', 'ability'].some(type => type === event.playingType)
            },
            handler: () => {
                this.controller.modifyGhostRock(1);
                this.game.addMessage('{0} collects 1 GR thanks to {1}', this.controller, this);
            }
        });
        this.action({
            title: 'Noon: Baird\'s Debt Collections',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand()
            ],
            target: {
                activePromptTitle: 'Choose a deed to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card !== this &&
                        !requireCard(card).booted
                },
                cardType: ['deed'],
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = BairdsDebtCollections;
