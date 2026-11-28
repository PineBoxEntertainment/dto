import { requireShootout, requireDude, requirePull } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class VioletEsperanza extends DudeCard {
    static code = '21033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Violet Esperanza',
            playType: ['shootout'],
            condition: () => this.isParticipating() &&
                this.controller === requireShootout(this.game).leaderPlayer &&
                requireShootout(this.game).isJob(),
            cost: [
                ability.costs.ace(card => card.parent === this && card.hasKeyword('hex')),
                ability.costs.pull()
            ],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (Number(card.bullets) < this.bounty)
                },
                gameAction: 'ace',
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                if (Number(requirePull(context).pulledValue) > Number(chosenTarget.value)) {
                    this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and aces {2} to ace {3}', context.player, this, context.costs.ace, chosenTarget);
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} and aces {2} in attempt to ace {3} but nothing happens', context.player, this, context.costs.ace, chosenTarget);
                }
            }
        });
    }
}
export = VioletEsperanza;
