import type { NonChoosingOpponent } from './types/prompts.js';
import AbilityTargetMessages = require('./AbilityTargetMessages');
import AbilityChoiceSelection = require('./AbilityChoiceSelection');
import CardSelector = require('./CardSelector');
import Messages = require('./Messages');
import BaseCardSelector = require('./CardSelectors/BaseCardSelector');

import type { SelectableCard, SelectorCardType } from './types/selectors.js';
import type { ChoosingPlayer, TargetContext, TargetProperties, TargetSelectPrompt, PromptButton } from './types/prompts.js';
import type BaseCardSelectorType = require('./CardSelectors/BaseCardSelector.js');

type WithoutMessages<Props> = Props extends unknown ? Omit<Props, 'message' | 'messages'> : never;
type TargetMessages<Context extends TargetContext<Card, Player>, Card extends SelectableCard, Player> = Pick<AbilityTargetMessages<Context>, 'outputSelected' | 'outputUnable' | 'outputNoneSelected' | 'outputSkipped'>;
type RuntimeProperties<Card extends SelectableCard, Player, Context extends TargetContext<Card, Player>> = WithoutMessages<TargetProperties<Card, Player, Context>> & { messages: TargetMessages<Context, Card, Player> };

class AbilityTarget<Card extends SelectableCard = SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & { getOpponent(): Player | NonChoosingOpponent } = ChoosingPlayer<Card>, Context extends TargetContext<Card, Player> = TargetContext<Card, Player>, Name extends string = string> {
    type: 'choose' | 'select';
    choosingPlayer: NonNullable<TargetProperties<Card, Player, Context>['choosingPlayer']>;
    name: Name;
    properties: RuntimeProperties<Card, Player, Context>;
    selector: BaseCardSelectorType<Card, Context>;
    messages: TargetMessages<Context, Card, Player>;
    ifAble: boolean;
    autoSelect: boolean;
    activePromptTitle: string | undefined;
    cardType: SelectorCardType | SelectorCardType[];
    static create<Card extends SelectableCard = SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & { getOpponent(): Player | NonChoosingOpponent } = ChoosingPlayer<Card>, Context extends TargetContext<Card, Player> = TargetContext<Card, Player>, Name extends string = string>(name: Name, properties: TargetProperties<Card, Player, Context>): AbilityTarget<Card, Player, Context, Name> {
        const {message, messages, ...rest} = properties;
        const defaultMessages = (properties.choosingPlayer === 'each' || properties.choosingPlayer === 'eachOpponent') ? Messages.eachPlayerTargeting : null;

        const abilityMessages = new AbilityTargetMessages<Context>({
            message,
            messages: messages || defaultMessages
        });

        // Rest/spread does not preserve the stat-mode union in generic inference.
        // Only message inputs are replaced; all selector properties stay intact.
        const normalized = Object.assign(rest, { messages: abilityMessages }) as RuntimeProperties<Card, Player, Context>;
        return new AbilityTarget<Card, Player, Context, Name>(name, normalized);
    }

    constructor(name: Name, properties: RuntimeProperties<Card, Player, Context>) {
        this.type = properties.type || 'choose';
        this.choosingPlayer = properties.choosingPlayer || 'current';
        this.name = name;
        this.properties = properties;
        this.selector = CardSelector.for<Card, Context>(properties);
        this.messages = properties.messages;
        this.ifAble = !!properties.ifAble;
        this.autoSelect = properties.autoSelect || properties.autoSelect === false ? properties.autoSelect : false;
        this.activePromptTitle = properties.activePromptTitle;
        this.cardType = properties.cardType || [];
    }

    canResolve(context: Context) {
        const players = this.getChoosingPlayers(context);
        return this.ifAble || players.length > 0 && players.every(choosingPlayer => {
            context.choosingPlayer = choosingPlayer;
            return this.selector.hasEnoughTargets(context);
        });
    }

    resolve(context: Context) {
        const results = this.getChoosingPlayers(context).map(choosingPlayer => {
            context.choosingPlayer = choosingPlayer;
            const eligibleCards = this.selector.getEligibleTargets(context);
            return new AbilityChoiceSelection<Card, Player, Name>({
                choosingPlayer: choosingPlayer,
                eligibleChoices: eligibleCards,
                targetingType: this.type,
                name: this.name
            });
        });

        for(const result of results) {
            context.game.queueSimpleStep(() => {
                this.resolveAction(result, context);
            });
        }

        return results;
    }

    getChoosingPlayers(context: Context): Player[] {
        const choosingPlayer = this.choosingPlayer;
        if(typeof choosingPlayer === 'function') {
            return context.game.getPlayersInFirstPlayerOrder().filter(player => choosingPlayer.call(this, player));
        }

        if(this.choosingPlayer === 'each') {
            return context.game.getPlayersInFirstPlayerOrder();
        }

        if(this.choosingPlayer === 'eachOpponent') {
            return context.game.getOpponentsInFirstPlayerOrder(context.player);
        }

        if(this.choosingPlayer === 'thisIfLegal') {
            if(!context.player.isCheatin()) {
                return [context.player];
            }
            return [this.getChoosingOpponent(context)];
        }

        if(this.choosingPlayer === 'opponent') {
            return [this.getChoosingOpponent(context)];
        }

        if(this.choosingPlayer === 'thisIfShootout') {
            if(context.game.shootout) {
                return [context.player];
            }
            return [this.getChoosingOpponent(context)];
        }

        return [context.player];
    }

    private getChoosingOpponent(context: Context): Player {
        const opponent = context.player.getOpponent();
        const choosingOpponent = context.game.getPlayers().find(player => player === opponent);
        if(!choosingOpponent) {
            throw new TypeError('An opponent target requires a participating player');
        }
        return choosingOpponent;
    }

    private townSquare(context: Context): Card {
        // Special-target definitions are the only path that can request the virtual board card.
        return context.game.townsquare.locationCard as Card;
    }

    resolveAction(result: AbilityChoiceSelection<Card, Player, Name>, context: Context) {
        context.choosingPlayer = result.choosingPlayer;
        context.currentTargetSelection = result;

        if(BaseCardSelector.isAllowedSpecialTarget(this.cardType)) {
            switch(this.cardType) {
                case 'townsquare':
                    result.resolve(this.townSquare(context));
                    this.messages.outputSelected(context.game, context);
                    return;
                case 'currentHome': {
                    const outfit = context.choosingPlayer.getOutfitCard();
                    // A special home target retains the outfit identity supplied by its player.
                    result.resolve(outfit as Card);
                    this.messages.outputSelected(context.game, context);
                    return;
                }
                case 'location':
                    break;
                default:
                    this.messages.outputUnable(context.game, context);
                    result.reject();
                    return;
            }
        }

        const unableToSelect = !this.selector.hasEnoughTargets(context) || this.selector.optional && result.hasNoChoices();
        if(this.ifAble && unableToSelect) {
            this.messages.outputUnable(context.game, context);
            result.reject();
            return;
        }
        let buttons: PromptButton<Card>[] = [];
        if((this.cardType.includes('location') || this.cardType.includes('townsquare')) &&
            this.selector.canTarget(this.townSquare(context), context)) {
            buttons = [{ text: 'Town Square' }];
            this.activePromptTitle = this.activePromptTitle || 'Select target location for movement';
        }

        const { cardCondition: _condition, choosingPlayer: _chooser, messages: _messages, ...otherProperties } = this.properties;
        const promptProperties: TargetSelectPrompt<Card, Player, Context> = {
            activePromptTitle: this.activePromptTitle,
            context: context,
            source: context.source,
            selector: this.selector,
            autoSelect: this.autoSelect,
            additionalButtons: buttons,
            onSelect: (player, card) => {
                result.resolve(card);
                if(!card || Array.isArray(card) && card.length === 0) {
                    this.messages.outputNoneSelected(context.game, context);
                } else {
                    this.messages.outputSelected(context.game, context);
                }
                return true;
            },
            onCancel: () => {
                if(this.ifAble) {
                    result.reject();
                } else {
                    result.cancel();
                }
                this.messages.outputSkipped(context.game, context);
                return true;
            },
            onMenuCommand: () => {
                result.resolve(this.townSquare(context));
                this.messages.outputSelected(context.game, context);
                return true;
            }
        };
        context.game.promptForSelect(result.choosingPlayer, Object.assign(promptProperties, otherProperties));
    }
}

export = AbilityTarget;
