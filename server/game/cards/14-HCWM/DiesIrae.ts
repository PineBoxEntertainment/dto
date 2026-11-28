import { requireDudes, requireContext, requireAbility, requireCard } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class DiesIrae extends SpellCard {
    static code = '22047';
    declare private abilityContext?: ScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Dies Irae',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 8,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.abilityContext = context;
                this.game.onceConditional('onShooterPicked', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.controller.equals(context.player)
                }, () => {
                    let deadDudes = context.player.deadPile.filter(card => isDudeCard(card));
                    if (!deadDudes.length) {
                        return;
                    }
                    if (deadDudes.length > 4) {
                        this.game.promptForSelect(context.player, {
                            activePromptTitle: 'Select 4 dudes to contribute',
                            waitingPromptTitle: 'Waiting for opponent to select 4 dead dudes',
                            cardCondition: card => deadDudes.some(dude => dude === card),
                            numCards: 4,
                            multiSelect: true,
                            onSelect: (player, cards) => {
                                if (!Array.isArray(cards)) {
                                    throw new TypeError('This selection requires a card collection');
                                }
                                const selectedCards = requireDudes(cards);
                                this.diesIraeBonus(player, selectedCards);
                                return true;
                            },
                            source: this
                        });
                    }
                    else {
                        this.diesIraeBonus(context.player, deadDudes);
                    }
                });
                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                    match: context.player,
                    effect: ability.effects.dudesCannotFlee()
                }));
                this.game.addMessage('{0} uses {1} to choose 4 dudes from Boot Hill to contribute once they pick their shooter. ' +
                    'Their dudes cannot flee shootout this round', context.player, this);
            },
        });
    }
    diesIraeBonus(player: Player, cards: import('../../dudecard.js')[]) {
        let studBonus = 0;
        let drawBonus = 0;
        cards.forEach(card => {
            if (card.isDraw()) {
                drawBonus += 1;
            }
            if (card.isStud()) {
                studBonus += 1;
            }
        });
        if (studBonus) {
            this.untilEndOfShootoutRound(requireAbility(requireContext(this.abilityContext)), ability => ({
                match: player,
                effect: ability.effects.modifyPosseStudBonus(studBonus)
            }));
        }
        if (drawBonus) {
            this.untilEndOfShootoutRound(requireAbility(requireContext(this.abilityContext)), ability => ({
                match: player,
                effect: ability.effects.modifyPosseDrawBonus(drawBonus)
            }));
        }
        this.game.addMessage('{0} gets {1} stud bonus and {2} draw bonus thanks to {3} and squad of angels: {4}', requireContext(this.abilityContext).player, studBonus, drawBonus, this, cards);
    }
}
export = DiesIrae;
