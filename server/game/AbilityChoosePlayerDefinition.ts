import type { ChoosingPlayer, PlayerChoiceContext, PlayerChoiceProperties, PlayerCondition } from './types/prompts.js';
import AbilityChoiceSelection = require('./AbilityChoiceSelection');
import ChoosePlayerPrompt = require('./gamesteps/ChoosePlayerPrompt');

class AbilityChoosePlayerDefinition<Card = unknown, Player extends ChoosingPlayer<Card> = ChoosingPlayer<Card>, Context extends PlayerChoiceContext<Player, Card> = PlayerChoiceContext<Player, Card>> {
    name: 'opponent' | 'chosenPlayer';
    condition: (player: Player, context: Context) => boolean;
    activePromptTitle: string | undefined;
    waitingPromptTitle: string | undefined;
    static create<Card = unknown, Player extends ChoosingPlayer<Card> = ChoosingPlayer<Card>, Context extends PlayerChoiceContext<Player, Card> = PlayerChoiceContext<Player, Card>>(properties: PlayerChoiceProperties<Player, Context>): AbilityChoosePlayerDefinition<Card, Player, Context> | null {
        if(properties.chooseOpponent) {
            const opponentCondition = AbilityChoosePlayerDefinition.createConditionFunction(properties.chooseOpponent);
            return new AbilityChoosePlayerDefinition<Card, Player, Context>({
                name: 'opponent',
                condition: (player, context) => player !== context.choosingPlayer && opponentCondition(player, context),
                activePromptTitle: 'Select an opponent',
                waitingPromptTitle: 'Waiting for player to select an opponent'
            });
        }

        if(properties.choosePlayer) {
            return new AbilityChoosePlayerDefinition({
                name: 'chosenPlayer',
                condition: properties.choosePlayer,
                activePromptTitle: 'Select a player',
                waitingPromptTitle: 'Waiting for player to select a player'
            });
        }

        return null;
    }

    static createConditionFunction<Player, Context>(conditionProperty: PlayerCondition<Player, Context> | undefined): (player: Player, context: Context) => boolean {
        if(typeof(conditionProperty) === 'function') {
            return conditionProperty;
        }

        return () => true;
    }

    constructor({ name, condition, activePromptTitle, waitingPromptTitle }: { name: 'opponent' | 'chosenPlayer'; condition?: PlayerCondition<Player, Context>; activePromptTitle?: string; waitingPromptTitle?: string }) {
        this.name = name;
        this.condition = AbilityChoosePlayerDefinition.createConditionFunction(condition);
        this.activePromptTitle = activePromptTitle;
        this.waitingPromptTitle = waitingPromptTitle;
    }

    eligibleChoices(context: Context) {
        context.choosingPlayer = context.player;
        return context.game.getPlayers().filter(player => this.isEligible(player, context));
    }

    isEligible(player: Player, context: Context) {
        return this.condition(player, context);
    }

    canResolve(context: Context) {
        return this.eligibleChoices(context).length > 0;
    }

    resolve(context: Context) {
        const choices = this.eligibleChoices(context);
        const result = new AbilityChoiceSelection({
            name: this.name,
            choosingPlayer: context.player,
            eligibleChoices: choices
        });

        const prompt = new ChoosePlayerPrompt<Card, Player>(context.game, context.player, {
            condition: player => choices.includes(player),
            activePromptTitle: this.activePromptTitle,
            waitingPromptTitle: this.waitingPromptTitle,
            source: context.source,
            onSelect: chosenPlayer => {
                if(this.name === 'opponent') {
                    context.opponent = chosenPlayer;
                } else {
                    context.chosenPlayer = chosenPlayer;
                }
                result.resolve(chosenPlayer);
            },
            onCancel: () => {
                result.cancel();
            }
        });

        context.game.queueStep(prompt);

        return result;
    }
}

export = AbilityChoosePlayerDefinition;
