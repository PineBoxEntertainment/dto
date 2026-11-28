import { requireDude, requireContext, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class BlueLightnin extends GoodsCard {
    static code = '22038';
    declare private abilityContext?: ScriptContext;
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Blue Lightin\'',
            playType: ['shootout'],
            repeatable: true,
            cost: ability.costs.boot(card => card.parent === this.parent &&
                card.hasKeyword('hex')),
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to give +1', context.player, this),
            handler: context => {
                this.abilityContext = context;
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: `Choose bonus for ${requireDude(this.parent).title}`,
                        buttons: [
                            { text: '+1 Huckster skill', method: 'giveBonus', arg: 'hucksterBonus' },
                            { text: '+1 bullet', method: 'giveBonus', arg: 'bulletBonus' }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    giveBonus(player: Player, arg: string) {
        if (arg === 'hucksterBonus') {
            this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                match: requireDude(this.parent),
                effect: ability.effects.modifySkillRating('huckster', 1)
            }));
            this.game.addMessage('{0} uses {1} and boots {2} to give {3} +1 Huckster skill rating', player, this, requireContext(this.abilityContext).costs.boot, this.parent);
        }
        else if (arg === 'bulletBonus') {
            this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                match: requireDude(this.parent),
                effect: ability.effects.modifyBullets(1)
            }));
            this.game.addMessage('{0} uses {1} and boots {2} to give {3} +1 bullets', player, this, requireContext(this.abilityContext).costs.boot, this.parent);
        }
        return true;
    }
}
export = BlueLightnin;
