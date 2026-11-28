import type { NonChoosingOpponent } from './prompts.js';
import type {SelectableCard} from './selectors.js';
import type {CardSelectionProperties} from './prompts.js';
import type {SelectionContext} from './selectors.js';
import type {ActionPlayer} from './cardActions.js';
import type {ReactionPlayer} from './triggeredAbilities.js';

export interface SpellCard extends SelectableCard {
    title?: string;
    location: string | undefined;
    canCastSpell?(spell: SpellCard): boolean | null | undefined;
    getSkillForCard?(spell: SpellCard): string | undefined;
}
export interface SpellPlayer<Card extends SpellCard> {
    cardsInPlay: Card[];
    pullForSkill<Context>(difficulty: number | undefined, skillName: string | undefined,
        properties: {successHandler(context: Context): unknown; failHandler(context: Context): unknown; pullingDude: Card; source: Card},
        context: Context): void;
}
export interface SpellActionPlayer<Card extends SpellCard> extends Omit<ActionPlayer<Card>, 'getOpponent'>, SpellPlayer<Card> {
    getOpponent(): SpellActionPlayer<Card> | NonChoosingOpponent;
}
export interface SpellReactionPlayer<Card extends SpellCard> extends Omit<ReactionPlayer<Card>, 'getOpponent'>, SpellPlayer<Card> {
    getOpponent(): SpellReactionPlayer<Card> | NonChoosingOpponent;
}
export interface SpellContext<Card extends SpellCard, Player extends SpellPlayer<Card>> {
    player: Player;
    target?: unknown;
    caster?: Card;
    difficulty?: number | null;
}
export interface SpellGame<Card extends SpellCard, Player, Context extends SelectionContext<Card>> {
    promptForSelect(player: Player, properties: CardSelectionProperties<Card, Player, Context>): void;
    addMessage(format: string, ...args: unknown[]): void;
}
export interface SpellProperties<Context> {
    difficulty?: number | ((context: Context) => number);
    onSuccess(context: Context): unknown;
    onFail?: (context: Context) => unknown;
}
