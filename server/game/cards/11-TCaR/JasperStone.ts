import type DudeCard = require('../../dudecard.js');
import { requireDude, requireAbility, requireShootout, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import LegendCard = require('../../legendcard.js');
class JasperStone extends LegendCard {
    static code = '19003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => !this.game.getShootoutGameLocation().isHome(this.owner),
            match: this.owner,
            effect: ability.effects.onlyShooterContributes()
        });
        this.reaction({
            title: 'Jasper Stone',
            when: {
                onPossesFormed: () => true
            },
            cost: [ability.costs.bootSelf()],
            target: {
                activePromptTitle: 'Choose opposing dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const jaspersPosse = requireContext(requireShootout(this.game).getPosseByPlayer(context.player));
                this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                    condition: () => this.game.shootout &&
                        chosenTarget.isOpposing(context.player) &&
                        jaspersPosse.getDudes(dude => !dude.isToken()).length > 0,
                    match: context.player,
                    effect: ability.effects.modifyPosseShooterBonus(2)
                }));
                this.game.addMessage('{0} uses {1} to give their shooter +2 bullets while opposing {2}', context.player, this, chosenTarget);
                const eventHandler = () => {
                    const givePermBonuses = (card: DudeCard) => {
                        card.modifyBullets(1);
                        card.modifyControl(1);
                        this.game.addMessage('{0} gives +1 permanent bullets and +1 permanent CP to {1} thanks to {2}', context.player, card, this);
                    };
                    if (jaspersPosse.shooter && jaspersPosse.shooter.isParticipating()) {
                        givePermBonuses(jaspersPosse.shooter);
                    }
                    else {
                        this.game.onceConditional('onShooterPicked', {
                            until: 'onShootoutPhaseFinished',
                            condition: event => context.player.equals(event.card.controller)
                        }, event => givePermBonuses(event.card));
                    }
                };
                this.game.onceConditional('onCardAced', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.equals(chosenTarget)
                }, eventHandler);
            }
        });
    }
}
export = JasperStone;
