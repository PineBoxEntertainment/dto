import { requireAbility, requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class AloneInTheDark extends SpellCard {
    static code = '26046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({ title: 'Shootout: Isolate an opposing dude', playType: 'shootout', cost: ability.costs.bootSelf(),
            target: { activePromptTitle: 'Choose an opposing dude', cardType: 'dude', cardCondition: { location: 'play area', controller: 'opponent', participating: true } },
            difficulty: context => Number(requireDude(context.target).getGrit(context)),
            onSuccess: context => {
                const shootout = requireShootout(this.game);
                this.untilEndOfShootoutRound(requireAbility(context), ability => ({ targetController: 'any', match: requireDude(context.target), effect: [
                    { ...ability.effects.doesNotProvideBulletRatings(this), title: 'Alone in the Dark: no bullets' },
                    { ...ability.effects.cannotBeChosenAsCasualty(this), title: 'Alone in the Dark: no casualties' }
                ] }));
                const check = () => {
                    if(this.game.shootout !== shootout) {
                        return;
                    }
                    const effects = this.game.effectEngine.effects.filter(effect => effect.effect.title?.startsWith('Alone in the Dark:'));
                    for(const player of this.game.getPlayers()) {
                        const dudes = shootout.getPosseByPlayer(player)?.getDudes() || [];
                        if(dudes.length && dudes.every(dude => effects.some(effect => effect.effect.title === 'Alone in the Dark: no bullets' && effect.isAppliedTo(dude)))) {
                            this.game.effectEngine.unapplyAndRemove(effect => effects.includes(effect) && dudes.some(dude => effect.isAppliedTo(dude)));
                        }
                    }
                };
                const events = ['onDudeJoinedPosse', 'onDudeLeftPosse', 'onCardAbilityResolved', 'onCardTakenControl'];
                for(const event of events) {
                    this.game.on(event, check);
                }
                const cleanup = () => {
                    for(const event of events) {
                        this.game.removeListener(event, check);
                    }
                };
                this.game.once('onShootoutRoundFinished', cleanup);
                this.game.once('onShootoutPhaseFinished', cleanup);
                check();
            }
        });
    }
}
export = AloneInTheDark;
