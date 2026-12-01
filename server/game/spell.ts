import type {SpellCard, SpellPlayer, SpellContext, SpellGame, SpellProperties} from './types/spells.js';
import type DrawCard = require('./drawcard.js');
import type DudeCard = require('./dudecard.js');
import type {PullContext} from './types/core.js';
import type {SelectionContext} from './types/selectors.js';

class Spell<Card extends SpellCard, Player extends SpellPlayer<Card>,
    Context extends SpellContext<Card, Player> & SelectionContext<Card> & PullContext> {
    difficulty: SpellProperties<Context>['difficulty'];
    onSuccess: SpellProperties<Context>['onSuccess'];
    onFail: NonNullable<SpellProperties<Context>['onFail']>;
    constructor(public ability: {card: DrawCard; game: SpellGame<Card, Player, Context>}, properties: SpellProperties<Context>) {
        this.difficulty = properties.difficulty;
        this.onSuccess = properties.onSuccess;
        if(!this.onSuccess) {
            throw new Error('Spell Actions must have a `onSuccess` property.');
        }
        this.onFail = properties.onFail || (() => true);
        if(this.ability.card.getType() !== 'spell') {
            throw new Error('This is not a spell card!');
        }
    }
    executeSpell(context: Context, abilityHandler?: (context: Context) => unknown) {
        const possibleCasters = context.player.cardsInPlay.filter((card): card is DudeCard =>
            isCaster(card) && card.location === 'play area' && card.getType() === 'dude' && !!this.canCast(card));
        if(possibleCasters.length === 1) {
            context.caster = possibleCasters[0];
            this.castSpell(context, abilityHandler);
        } else {
            this.ability.game.promptForSelect(context.player, {
                activePromptTitle: 'Select spell caster for ' + this.ability.card.title,
                context,
                cardCondition: card => new Set<unknown>(possibleCasters).has(card),
                onSelect: (player, card) => {
                    if(!card || Array.isArray(card)) {
                        throw new TypeError('A spell requires one selected caster');
                    }
                    if(!isCaster(card)) {
                        throw new TypeError('A spell requires a dude caster');
                    }
                    context.caster = card;
                    this.castSpell(context, abilityHandler);
                    return true;
                }
            });
        }
    }
    castSpell(context: Context, abilityHandler: (context: Context) => unknown = () => true) {
        const caster = context.caster;
        const getSkill = caster?.getSkillForCard;
        if(!caster || !getSkill) {
            throw new TypeError('A spell requires a caster with a skill');
        }
        const skillName = getSkill.call(caster, this.ability.card);
        if(context.target) {
            this.ability.game.addMessage('{0}\'s {1} {2} attempts to cast {3} on {4}',
                context.player, skillName, caster, this.ability.card, context.target);
        } else {
            this.ability.game.addMessage('{0}\'s {1} {2} attempts to cast {3}', context.player, skillName, caster, this.ability.card);
        }
        abilityHandler(context);
        let finalDifficulty = this.difficulty;
        if(typeof finalDifficulty === 'function') {
            finalDifficulty = finalDifficulty(context);
        }
        context.difficulty = finalDifficulty;
        // The handler may change the caster; preserve that live lookup.
        if(!context.caster) {
            throw new TypeError('A spell pull requires its caster');
        }
        context.player.pullForSkill(finalDifficulty, skillName, {
            successHandler: value => this.onSuccess(value), failHandler: value => this.onFail(value),
            pullingDude: context.caster, source: this.ability.card
        }, context);
    }
    canBeCasted(player: Player) {
        // Preserve the caster object/undefined result, rather than coercing it.
        return player.cardsInPlay.find((card): card is DudeCard => isCaster(card) && card.getType() === 'dude' && !!this.canCast(card));
    }
    private canCast(card: DudeCard) {
        const predicate = card.canCastSpell;
        if(!predicate) {
            throw new TypeError('A dude must provide spell-casting permission');
        }
        return predicate.call(card, this.ability.card);
    }
}
function isCaster(card: unknown): card is DudeCard {
    return typeof card === 'object' && card !== null && 'getType' in card && typeof card.getType === 'function' && card.getType() === 'dude' && 'canCastSpell' in card && typeof card.canCastSpell === 'function' && 'getSkillForCard' in card && typeof card.getSkillForCard === 'function';
}
export = Spell;
