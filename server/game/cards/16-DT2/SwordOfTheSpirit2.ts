import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import SpellCard = require('../../spellcard.js');
class SwordOfTheSpirit2 extends SpellCard {
    static code = '24200';
    setupCardAbilities() {
        this.spellAction({
            title: 'Sword of the Spirit',
            playType: 'noon',
            difficulty: 7,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose a dude',
                    waitingPromptTitle: 'Waiting for opponent to choose a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller),
                    cardType: 'dude',
                    onSelect: (player, dudeWithWeapon) => {
                        const selectedDudeWithWeapon = requireDude(dudeWithWeapon);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedDudeWithWeapon,
                            effect: ability.effects.modifyBullets(1)
                        }));
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            condition: () => selectedDudeWithWeapon.hasAttachmentWithKeywords(['melee', 'weapon']),
                            match: card => card.equals?.(selectedDudeWithWeapon),
                            effect: [
                                ability.effects.setAsStud(),
                                ability.effects.cannotBeAffected('opponent', context => context.source && context.source.getType() === 'spell')
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} to bless {2}\'s weapon to give them +1 bullets, ' +
                            'and while wielding the melee weapon, they become a stud, and cannot be affected by opposing spells', player, this, selectedDudeWithWeapon);
                        return true;
                    }
                });
            },
        });
    }
}
export = SwordOfTheSpirit2;
