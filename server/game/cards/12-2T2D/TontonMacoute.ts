import { requireContext, requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class TontonMacoute extends DudeCard {
    static code = '20016';
    private abilityContext?: DudeScriptContext;
    private targetWeapons: DrawCard[] = [];
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Tonton Macoute',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.abilityContext = Object.assign(context, { target: chosenTarget });
                this.targetWeapons = chosenTarget.getAttachmentsByKeywords(['weapon'])
                    .filter(weapon => !weapon.booted && weapon.allowGameAction('boot', context));
                if (this.targetWeapons.length === 0) {
                    this.reduceBullets(context.player);
                }
                else {
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: `Choose action on ${chosenTarget.title}`,
                            buttons: [
                                {
                                    text: 'Give them -2 bullets',
                                    method: 'reduceBullets',
                                    disabled: !requireContext(this.abilityContext).target.allowGameAction('decreaseBullets', context)
                                },
                                { text: 'Boot their weapon', method: 'bootWeapon' }
                            ]
                        },
                        source: this
                    });
                }
            }
        });
    }
    reduceBullets(player: Player) {
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: ability.effects.modifyBullets(-2)
        }));
        this.game.addMessage('{0} uses {1} to give {2} -2 bullets', player, this, requireContext(this.abilityContext).target);
        return true;
    }
    bootWeapon(player: Player) {
        requireAbility(requireContext(this.abilityContext)).selectAnotherTarget(player, requireContext(this.abilityContext), {
            activePromptTitle: 'Select a weapon to boot',
            cardCondition: card => this.targetWeapons.some(weapon => weapon === card),
            autoSelect: true,
            gameAction: 'boot',
            onSelect: (player, card) => {
                const selectedCard = requireCard(card);
                this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), this.abilityContext).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2} on {3}', player, this, selectedCard, requireContext(this.abilityContext).target);
                });
                return true;
            },
            source: this
        });
        return true;
    }
}
export = TontonMacoute;
