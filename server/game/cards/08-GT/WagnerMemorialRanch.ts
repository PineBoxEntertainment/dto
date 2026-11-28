import { requireDude, requireCard } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class WagnerMemorialRanch extends DeedCard {
    static code = '14015';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.startingCondition = () => this.owner.getFaction() === Factions.Entrepreneurs;
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onPullForSkill'>>({
            title: 'React: Wagner Memorial Ranch',
            triggerBefore: true,
            when: {
                onPullForSkill: event => event.player === this.controller &&
                    event.properties.source && event.properties.source.hasKeyword('gadget') &&
                    event.properties.pullingDude?.gamelocation === this.uuid
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to lower difficulty of skill check by 2 to {2}', context.player, this, Number(context.event.difficulty) - 2),
            handler: context => {
                const eventHandler = (event: CardScriptEvent<'onPullSuccess'>) => {
                    let unbootText = '';
                    if (requireDude(event.pullingDude).booted) {
                        this.game.resolveGameAction(GameActions.unbootCard({
                            card: requireDude(event.pullingDude)
                        }), context);
                        unbootText = 'unboots {1}';
                    }
                    if (requireCard(event.source).hasOneOfKeywords(['horse', 'improvement'])) {
                        this.modifyProduction(1);
                        unbootText += unbootText ? ' and ' : '';
                        unbootText += 'gives +1 production to {2}';
                    }
                    if (unbootText) {
                        this.game.addMessage('{0} ' + unbootText, context.player, event.pullingDude, this);
                    }
                };
                const saveEventHandler = context.event.handler;
                context.replaceHandler(pullSkillEvent => {
                    this.game.onceConditional('onPullSuccess', {
                        condition: event => event.source === pullSkillEvent.properties.source &&
                            event.pullingDude === pullSkillEvent.properties.pullingDude
                    }, eventHandler);
                    pullSkillEvent.difficulty = Number(pullSkillEvent.difficulty) - 2;
                    saveEventHandler(pullSkillEvent);
                    this.game.queueSimpleStep(() => {
                        this.game.removeListener('onPullSuccess', eventHandler);
                    });
                });
            }
        });
    }
}
export = WagnerMemorialRanch;
