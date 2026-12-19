import { requireAbility, requireDudes } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import type DudeCard = require('../../dudecard.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');

class StrengthOfFellowship extends SpellCard {
    static code = '26048';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Make your dudes studs',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 8,
            onSuccess: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Choose any number of your dudes to boot',
                    cardType: 'dude',
                    multiSelect: true,
                    numCards: 0,
                    gameAction: 'boot',
                    cardCondition: {location: 'play area', controller: 'current', participating: true, booted: false},
                    onSelect: (player, cards) => {
                        const booted: DudeCard[] = [];
                        const boots = requireDudes(cards).map(card => GameActions.bootCard({card}).thenExecute(() => {
                            booted.push(card);
                        }));
                        this.game.resolveGameAction(GameActions.simultaneously(boots), context).thenExecute(() => {
                            this.applyAbilityEffect(requireAbility(context), ability => ({
                                match: booted,
                                effect: ability.effects.setAsStud()
                            }));
                            this.game.addMessage('{0} uses {1} to make {2} studs.', player, this, booted);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}

export = StrengthOfFellowship;
