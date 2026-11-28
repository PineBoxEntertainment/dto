import { requireShootout, requireAbility } from '../../types/cardScripts.js';
import type DudeCard = require('../../dudecard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import LegendCard = require('../../legendcard.js');
class HankKetchum extends LegendCard {
    static code = '22002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onPlayWindowClosed: event => this.game.shootout && this.owner.equals(this.game.shootout.leaderPlayer) &&
                    event.playWindow.name === 'shootout plays'
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShooterPicked: () => true,
                        onShootoutRoundFinished: () => true
                    },
                    match: card => card.location === 'play area' &&
                        isDudeCard(card) &&
                        card.controller.equals(this.owner) &&
                        card.isParticipating() &&
                        !this.isDudeWithHighestGrit(card),
                    effect: ability.effects.cannotBePickedAsShooter()
                }));
            }
        });
        this.action({
            title: 'Hank Ketchum',
            playType: ['resolution'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.hankKetchumCondition(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not meet the condition of single dude with at least one printed influence', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to give {2} Harrowed keyword until end of the shootout round', context.player, this, this.getSinglePosseDude()),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: this.getSinglePosseDude() ?? undefined,
                    effect: ability.effects.addKeyword('harrowed')
                }));
            }
        });
    }
    getSinglePosseDude() {
        if (!this.game.shootout) {
            return null;
        }
        const hankPosse = this.game.shootout.getPosseByPlayer(this.owner);
        if (!hankPosse) {
            return null;
        }
        const posseDudes = hankPosse.getDudes();
        if (posseDudes.length !== 1) {
            return null;
        }
        return posseDudes[0];
    }
    hankKetchumCondition() {
        const singleDude = this.getSinglePosseDude();
        return singleDude && Number(singleDude.getPrintedStat('influence')) >= 1;
    }
    isDudeWithHighestGrit(dude: DudeCard, context?: unknown) {
        const dudePosse = requireShootout(this.game).getPosseByPlayer(dude.controller);
        if (!dudePosse) {
            return false;
        }
        const highestGrit = dudePosse.getDudes().reduce((highestGrit, dude) => {
            return Math.max(Number(dude.getGrit(context)), highestGrit);
        }, 0);
        return dudePosse.getDudes().filter(dude => dude.getGrit(context) === highestGrit).includes(dude);
    }
}
export = HankKetchum;
