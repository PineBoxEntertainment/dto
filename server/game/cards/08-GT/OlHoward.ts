import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class OlHoward extends DudeCard {
    static code = '14009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached<DrawCard>({
            effect: [
                ability.effects.setControl(0),
                ability.effects.setProduction(0),
                ability.effects.cannotIncreaseControl('any', context => context.source !== this),
                ability.effects.cannotDecreaseControl('any', context => context.source !== this),
                ability.effects.cannotIncreaseProduction('any', context => context.source !== this),
                ability.effects.cannotDecreaseProduction('any', context => context.source !== this)
            ]
        });
        this.reaction({
            title: 'React: Ol\' Howard',
            grifter: true,
            handler: context => {
                this.game.resolveGameAction(GameActions.search<typeof context>({
                    title: 'Select a deed for Ol\'Howard to haunt',
                    match: { type: 'deed' },
                    location: ['draw deck'],
                    numToSelect: 1,
                    message: {
                        format: '{player} plays {source} and searches their draw deck to put {searchTarget} into play'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and searches their draw deck, but does not find a deed'
                    },
                    handler: selectedDeed => {
                        const hauntedDeed = requireCard(selectedDeed);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card'
                        }, () => {
                            context.player.attach(this, hauntedDeed, 'ability', () => this.game.addMessage('{0} sends {1} to haunt {2}', context.player, this, hauntedDeed));
                        }), context.player, hauntedDeed);
                    },
                }), context);
            }
        });
    }
    canAttach(player: Player, card: DrawCard) {
        if (this.game.currentPhase !== 'setup') {
            return false;
        }
        return card.getType() === 'deed';
    }
}
export = OlHoward;
