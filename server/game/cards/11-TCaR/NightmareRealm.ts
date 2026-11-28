import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import type { GameEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class NightmareRealm extends SpellCard {
    static code = '19033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Nightmare Realm',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                ifAble: true
            },
            difficulty: 3,
            onSuccess: (context) => {
                const chosenTarget = context.target == null ? context.target : requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (chosenTarget) {
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.cannotLeaveShootout()
                    }));
                    this.game.addMessage('{0} uses {1} to prevent {2} from leaving this round and give them -1 bullets and -1 value each round', context.player, this, chosenTarget);
                    let eventHandler = (event: GameEvent<'onShooterToBePicked'>) => {
                        if (this.game.shootout && event.player === requireShootout(this.game).leaderPlayer) {
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: chosenTarget,
                                effect: [
                                    ability.effects.modifyBullets(-1),
                                    ability.effects.modifyValue(-1)
                                ]
                            }), context.causedByPlayType);
                        }
                    };
                    this.game.on('onShooterToBePicked', eventHandler);
                    this.game.once('onShootoutPhaseFinished', () => this.game.removeListener('onShooterToBePicked', eventHandler));
                }
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select your dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller &&
                        card.isParticipating()),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedDude,
                            effect: ability.effects.modifyBullets(1)
                        }));
                        this.game.addMessage('{0} uses {1} to give {2} +1 bullets', player, this, selectedDude);
                        return true;
                    },
                    source: this
                });
            },
        });
    }
}
export = NightmareRealm;
