import { isDudeCard } from '../../types/physicalCards.js';
import { requireContext, requireDude, requireBoardCard } from '../../types/cardScripts.js';
import type { ScriptReactionContext } from '../../types/cardScripts.js';
import type { EventNode } from '../../types/events.js';
import type { EventAbility } from '../../types/gameEvents.js';
import type { EngineCardTarget, EngineTargets } from '../../types/core.js';
import type ResolvedTargets = require('../../gamesteps/ResolvedTargets.js');
import type { SelectorProperties } from '../../types/selectors.js';
import type Player = require('../../player.js');
import type BaseCardSelector = require('../../CardSelectors/BaseCardSelector.js');
import ActionCard = require('../../actioncard.js');
import CardSelector = require('../../CardSelector.js');
import GameActions = require('../../GameActions/index.js');
// Both ability targeting and follow-up selection prompts raise this event.
type TargetChoiceEvent = EventNode & {
    name: 'onTargetsChosen';
    player: Player;
    ability: EventAbility;
    targets?: ResolvedTargets<EngineTargets, Player>;
    cards?: EngineCardTarget | EngineCardTarget[];
    properties?: SelectorProperties<EngineCardTarget, FallenContext> & {
        selector?: BaseCardSelector<EngineCardTarget, FallenContext>;
        onSelect(player: Player, cards: EngineCardTarget | EngineCardTarget[]): unknown;
    };
    handler(event: TargetChoiceEvent): unknown;
    replaceHandler(handler: (event: TargetChoiceEvent) => unknown): void;
};
type FallenContext = ScriptReactionContext<TargetChoiceEvent>;
class FallenStar extends ActionCard {
    static code = '23053';
    setupCardAbilities() {
        this.reaction<TargetChoiceEvent>({
            triggerBefore: true,
            title: 'Fallen Star',
            when: {
                onTargetsChosen: event => event.player !== this.owner &&
                    event.ability.playTypePlayed() === 'shootout' &&
                    (event.targets && event.targets.anySelection(selection => selection.choosingPlayer !== this.controller &&
                        isDudeCard(selection.value) && selection.value.controller === this.controller) ||
                        event.cards && this.someMatchesCondition(event.cards, isDudeCard))
            },
            targets: {
                original: {
                    activePromptTitle: 'Select dude that was targeted',
                    cardCondition: (card, context) => context.event.cards ?
                        this.someMatchesCondition(context.event.cards, eventCard => eventCard.equals(card)) :
                        requireContext(context.event.targets).getTargets().includes(card),
                    autoSelect: true
                },
                redirect: {
                    activePromptTitle: 'Select a target for redirection',
                    cardCondition: (card, context) => isDudeCard(card) && !card.booted && this.isEligibleTarget(card, context),
                    gameAction: 'boot'
                }
            },
            message: context => this.game.addMessage('{0} uses {1} to choose {2} as the target for {3} instead', context.player, this, context.targets.getTarget('redirect'), context.targets.getTarget('original')),
            handler: context => {
                const original = requireBoardCard(context.targets.getTarget('original'));
                const redirect = requireDude(context.targets.getTarget('redirect'));
                const savedEventHandler = context.event.handler;
                context.replaceHandler(event => {
                    this.game.resolveGameAction(GameActions.bootCard({ card: redirect }), context);
                    if (event.targets) {
                        const selection = event.targets.selections.find(selection => selection.value === original);
                        if (!selection?.resolve) {
                            throw new TypeError('Fallen Star requires a resolved target selection');
                        }
                        selection.resolve(redirect);
                        savedEventHandler(event);
                    }
                    if (event.cards) {
                        if (Array.isArray(event.cards)) {
                            const index = event.cards.indexOf(original);
                            event.cards[index] = redirect;
                        }
                        else {
                            event.cards = redirect;
                        }
                        requireContext(event.properties).onSelect(context.player, event.cards);
                    }
                });
            }
        });
    }
    isEligibleTarget(card: EngineCardTarget, context: FallenContext): boolean {
        if (card.controller !== this.controller || !isDudeCard(card)) {
            return false;
        }
        if (context.event.cards) {
            const properties = requireContext(context.event.properties);
            const selector = properties.selector || CardSelector.for<EngineCardTarget, FallenContext>(properties);
            return !this.someMatchesCondition(context.event.cards, eventCard => eventCard.equals(card)) && Boolean(selector.canTarget(card, context));
        }
        const targets = requireContext(context.event.targets);
        const selection = targets.selections.find(selection => selection.value === targets.getTargets()[0]);
        return !targets.getTargets().includes(card) && Boolean(selection?.isEligible?.(card));
    }
    someMatchesCondition(cards: EngineCardTarget | EngineCardTarget[], condition: (card: EngineCardTarget) => unknown): boolean {
        return (Array.isArray(cards) ? cards : [cards]).some(condition);
    }
}
export = FallenStar;
