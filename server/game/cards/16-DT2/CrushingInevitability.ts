import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import TechniqueCard = require('../../techniquecard.js');
class CrushingInevitability extends TechniqueCard {
    static code = '24245';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.techniqueAction({
            title: 'Shootout: Crushing Inevitability',
            playType: ['shootout'],
            cost: ability.costs.bootKfDude(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (chosenTarget.booted) {
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.doesNotProvideBulletRatings()
                    }));
                    this.game.addMessage('{0} uses {1} to prevent {2} from contributing to draw hands this round', context.player, this, chosenTarget);
                }
                if (Number(chosenTarget.value) < Number(context.kfDude.value)) {
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.selectAsFirstCasualty()
                    }));
                    this.game.addMessage('{0} uses {1} to force {2} to be selected as first casualty this round', context.player, this, chosenTarget);
                }
            },
        });
    }
}
export = CrushingInevitability;
