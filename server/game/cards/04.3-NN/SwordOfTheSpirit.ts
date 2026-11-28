import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import SpellCard = require('../../spellcard.js');
class SwordOfTheSpirit extends SpellCard {
    static code = '08018';
    setupCardAbilities() {
        this.spellAction({
            title: 'Sword of the Spirit',
            playType: 'noon',
            difficulty: 7,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Choose a dude',
                    waitingPromptTitle: 'Waiting for opponent to choose a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller &&
                        card.hasAttachmentWithKeywords(['melee', 'weapon'])),
                    cardType: 'dude',
                    onSelect: (player, dudeWithWeapon) => {
                        const selectedDudeWithWeapon = requireDude(dudeWithWeapon);
                        this.game.promptForSelect(player, {
                            activePromptTitle: 'Select a melee weapon',
                            waitingPromptTitle: 'Waiting for opponent to select melee weapon',
                            cardCondition: card => card instanceof DrawCard && card.location === 'play area' &&
                                card.parent && card.parent === selectedDudeWithWeapon &&
                                card.hasAllOfKeywords(['melee', 'weapon']),
                            cardType: 'goods',
                            autoSelect: true,
                            onSelect: (player, selectedWeapon) => {
                                const weapon = requireCard(selectedWeapon);
                                this.applyAbilityEffect(resolvedAbility, ability => ({
                                    condition: () => !!weapon.parent && weapon.parent === selectedDudeWithWeapon,
                                    match: selectedDudeWithWeapon,
                                    effect: [
                                        ability.effects.modifyBullets(1),
                                        ability.effects.setAsStud(),
                                        ability.effects.cannotBeAffected('opponent', context => context.source && context.source.getType() === 'spell')
                                    ]
                                }));
                                this.game.addMessage('{0} uses {1} to bless {2}\'s weapon. While they have {3}, they have +1 bullets, ' +
                                    'become a stud, and cannot be affected by opposing spells', player, this, selectedDudeWithWeapon, weapon);
                                return true;
                            }
                        });
                        return true;
                    }
                });
            },
        });
    }
}
export = SwordOfTheSpirit;
