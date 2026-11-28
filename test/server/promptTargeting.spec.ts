import UiPrompt = require('../../server/game/gamesteps/uiprompt.js');
import AllPlayerPrompt = require('../../server/game/gamesteps/allplayerprompt.js');
import PlayerOrderPrompt = require('../../server/game/gamesteps/playerorderprompt.js');
import MenuPrompt = require('../../server/game/gamesteps/menuprompt.js');
import ChoosePlayerPrompt = require('../../server/game/gamesteps/ChoosePlayerPrompt.js');
import ChooseYesNoPrompt = require('../../server/game/gamesteps/ChooseYesNoPrompt.js');
import AbilityChoosePlayerDefinition = require('../../server/game/AbilityChoosePlayerDefinition.js');
import AbilityTarget = require('../../server/game/AbilityTarget.js');
import type { SelectableCard, SelectionContext, ActionNames, ActionCombination } from '../../server/game/types/selectors.js';
import type { PromptCard, PromptData, ChoosingPlayer, TargetContext, TargetingGame, MenuPromptProperties,
    TargetSelectPrompt, PromptButton } from '../../server/game/types/prompts.js';
import type { TargetValue } from '../../server/game/types/abilities.js';
import type { QueuedStep } from '../../server/game/types/pipeline.js';

class Card implements SelectableCard, PromptCard {
    type = 'dude';
    title = 'Test dude';
    location = 'play area';
    booted = false;
    attachments: Card[] = [];
    game = {};
    constructor(public uuid: string, public controller: Player) {}
    getType() {
        return this.type;
    }
    getShortSummary() {
        return { uuid: this.uuid, title: this.title };
    }
    hasKeyword(_keyword: string) {
        return false;
    }
    isUnique() {
        return true;
    }
    isInLeaderPosse() {
        return false;
    }
    isInOpposingPosse() {
        return false;
    }
    isParticipating() {
        return false;
    }
    isWanted() {
        return false;
    }
    allowGameAction(_action: ActionNames | ActionCombination, _context: unknown) {
        return true;
    }
}
class Player implements ChoosingPlayer<Card> {
    prompts: PromptData<Card>[] = [];
    cancelledPrompts = 0;
    cheatin = false;
    opponent: Player = this;
    outfit = new Card('outfit', this);
    constructor(public name: string) {
        this.outfit.type = 'outfit';
    }
    setPrompt(prompt: PromptData<Card>) {
        this.prompts.push(prompt);
    }
    cancelPrompt() {
        this.cancelledPrompts++;
    }
    getOpponent(): Player {
        return this.opponent;
    }
    getOutfitCard() {
        return this.outfit;
    }
    isCheatin() {
        return this.cheatin;
    }
    equals(other: unknown) {
        return other === this;
    }
}
interface CapturedSelection {
    player: Player;
    chooser?: unknown;
    context: SelectionContext<Card>;
    buttons: PromptButton<Card>[];
    onSelect(player: Player, value: TargetValue<Card>): boolean;
    onCancel(): boolean;
    onMenuCommand(): boolean;
}
class Game implements TargetingGame<Card, Player> {
    alice = new Player('Alice');
    bob = new Player('Bob');
    players = [this.alice, this.bob];
    allCards = [new Card('alice', this.alice), new Card('bob', this.bob)];
    townsquare = { locationCard: new Card('townsquare', new Player('game')) };
    automaton?: Player;
    shootout?: object;
    solo = false;
    queued: QueuedStep<Player, Card, unknown>[] = [];
    simple: (() => unknown)[] = [];
    selections: CapturedSelection[] = [];
    menus: { player: Player; context: object; properties: MenuPromptProperties<Card> }[] = [];
    messages: unknown[][] = [];
    lookups: string[] = [];
    constructor() {
        this.alice.opponent = this.bob;
        this.bob.opponent = this.alice;
        this.townsquare.locationCard.type = 'townsquare';
    }
    isSolo() {
        return this.solo;
    }
    getPlayers(includeAutomaton = true) {
        return this.players.filter(player => includeAutomaton || player !== this.automaton);
    }
    getPlayersInFirstPlayerOrder() {
        return [...this.players];
    }
    getOpponentsInFirstPlayerOrder(player: Player) {
        return this.players.filter(other => other !== player);
    }
    getPlayerByName(name: string) {
        this.lookups.push(name); return this.players.find(player => player.name === name);
    }
    queueStep(step: QueuedStep<Player, Card, unknown>) {
        this.queued.push(step);
    }
    queueSimpleStep(handler: () => unknown) {
        this.simple.push(handler);
    }
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties<Card>) {
        this.menus.push({ player, context, properties });
    }
    promptForSelect<Context extends SelectionContext<Card>>(player: Player, properties: TargetSelectPrompt<Card, Player, Context>) {
        this.selections.push({ player, chooser: 'choosingPlayer' in properties.context ? properties.context.choosingPlayer : undefined,
            context: properties.context, buttons: properties.additionalButtons, onSelect: properties.onSelect,
            onCancel: properties.onCancel, onMenuCommand: properties.onMenuCommand });
    }
    addMessage(format: string, ...args: unknown[]) {
        this.messages.push([format, ...args]);
    }
    addAlert(type: string, format: string, ...args: unknown[]) {
        this.messages.push([type, format, ...args]);
    }
    drain() {
        while(this.simple.length) {
            this.simple.shift()!();
        }
    }
}
interface Context extends TargetContext<Card, Player> { game: Game; source: Card; round: number }
function fixture() {
    const game = new Game();
    const context: Context = { game, player: game.alice, source: game.allCards[0], round: 1 };
    return { game, context };
}

describe('typed prompts and ability targeting', () => {
    it('stamps buttons and controls while retaining their legacy shallow identity', () => {
        const { game } = fixture();
        const prompt = new UiPrompt<Card, Player, Game>(game);
        const original: PromptData<Card> = { buttons: [{ text: 'Choose' }, { text: 'Other', command: 'custom' }], controls: [{ type: 'targeting' }] };
        const stamped = prompt.addDefaultCommandToButtons(original);
        expect(stamped === original).toBe(false);
        expect(stamped.buttons === original.buttons).toBe(true);
        expect(stamped.buttons![0].command).toBe('menuButton');
        expect(stamped.buttons![1].command).toBe('custom');
        expect(stamped.buttons![0].promptId).toBe(prompt.promptId);
        expect(stamped.controls![0].promptId).toBe(prompt.promptId);
        expect(prompt.isCorrectPrompt(prompt.promptId.toUpperCase())).toBe(true);
        expect(prompt.isCorrectPrompt(null)).toBe(false);
        expect(prompt.isCorrectPrompt('old')).toBe(false);
    });

    it('runs Solo handling once and clears visible player prompts on completion', () => {
        const { game } = fixture();
        game.solo = true;
        game.automaton = game.bob;
        class SoloPrompt extends UiPrompt<Card, Player, Game> {
            handled = 0;
            handleSolo() {
                this.handled++;
            }
        }
        const prompt = new SoloPrompt(game);
        expect(prompt.continue()).toBe(false);
        expect(prompt.continue()).toBe(false);
        expect(prompt.handled).toBe(1);
        expect(game.bob.prompts).toEqual([]);
        prompt.complete();
        expect(prompt.continue()).toBe(true);
        expect(game.alice.cancelledPrompts).toBe(1);
        expect(game.bob.cancelledPrompts).toBe(0);
    });

    it('completes an all-player prompt only when each player satisfies its condition', () => {
        const { game } = fixture();
        const done = new Set<Player>();
        class Everyone extends AllPlayerPrompt<Card, Player, Game> {
            completionCondition(player: Player) {
                return done.has(player);
            }
        }
        const prompt = new Everyone(game);
        done.add(game.alice);
        expect(prompt.activeCondition(game.alice)).toBe(false);
        expect(prompt.isComplete()).toBe(false);
        done.add(game.bob);
        expect(prompt.isComplete()).toBe(true);
    });

    it('loads player order lazily once and preserves exhaustion as an absent current player', () => {
        const { game } = fixture();
        const prompt = new PlayerOrderPrompt<Card, Player, Game>(game, ['Bob', 'Alice']);
        expect(game.lookups).toEqual([]);
        expect(prompt.currentPlayer).toBe(game.bob);
        expect(prompt.currentPlayer).toBe(game.bob);
        expect(game.lookups).toEqual(['Bob', 'Alice']);
        prompt.completePlayer();
        expect(prompt.currentPlayer).toBe(game.alice);
        prompt.completePlayer();
        expect(prompt.currentPlayer).toBeUndefined();
        expect(prompt.isComplete()).toBe(true);
    });

    it('routes mapped card arguments only through the matching menu button and keeps method binding', () => {
        const { game } = fixture();
        const calls: unknown[][] = [];
        const receiver = { count: 0, select(player: Player, card: unknown, method: string) {
            this.count++; calls.push([player, card, method]); return true;
        } };
        const prompt = new MenuPrompt(game, game.alice, receiver, { activePrompt: { buttons: [{ method: 'select', card: game.allCards[0], mapCard: true }] } });
        expect(prompt.onMenuCommand(game.bob, 'alice', 'select')).toBe(false);
        expect(prompt.onMenuCommand(game.alice, 'bob', 'select')).toBe(false);
        expect(prompt.onMenuCommand(game.alice, 'alice', 'select')).toBe(true);
        expect(calls).toEqual([[game.alice, game.allCards[0], 'select']]);
        expect(receiver.count).toBe(1);
        expect(prompt.isComplete()).toBe(true);
    });

    it('rejects a menu method replaced by a non-function without completing the prompt', () => {
        const { game } = fixture();
        const receiver = { select() {
            return true;
        } };
        const prompt = new MenuPrompt(game, game.alice, receiver, { activePrompt: { buttons: [{ method: 'select' }] } });
        Reflect.set(receiver, 'select', true);
        expect(prompt.onMenuCommand(game.alice, 'arg', 'select')).toBe(false);
        expect(prompt.isComplete()).toBe(false);
    });

    it('shows Solo menus to the human opponent and dispatches as the automaton', () => {
        const { game } = fixture();
        game.solo = true;
        game.automaton = game.bob;
        let selected: Player | undefined;
        const receiver = { select(player: Player) {
            selected = player; return true;
        } };
        const prompt = new MenuPrompt(game, game.bob, receiver, { activePrompt: { buttons: [{ method: 'select' }] }, source: game.allCards[0] });
        expect(prompt.activeCondition(game.alice)).toBe(true);
        expect(prompt.activePrompt().promptInfo).toEqual({ type: 'info', message: 'Bob' });
        expect(prompt.waitingPrompt().menuTitle).toBe('Waiting for opponent to use Test dude');
        prompt.onMenuCommand(game.alice, 'arg', 'select');
        expect(selected).toBe(game.bob);
    });

    it('routes yes/no callbacks for Solo through the automaton', () => {
        const { game } = fixture();
        game.automaton = game.bob;
        const selected: Player[] = [];
        const prompt = new ChooseYesNoPrompt<Card, Player, Game>(game, game.bob, { title: 'Proceed?', onYes: player => selected.push(player) });
        expect(prompt.activeCondition(game.alice)).toBe(true);
        prompt.onMenuCommand(game.alice, 'yes');
        expect(selected).toEqual([game.bob]);
        expect(prompt.isComplete()).toBe(true);
    });

    it('automatically chooses the only eligible player and cancels with none', () => {
        const { game } = fixture();
        const selected: Player[] = [];
        let cancelled = 0;
        new ChoosePlayerPrompt<Card, Player, Game>(game, game.alice, { condition: player => player === game.bob, onSelect: player => selected.push(player) }).continue();
        new ChoosePlayerPrompt<Card, Player, Game>(game, game.alice, { condition: () => false, onSelect: player => selected.push(player), onCancel: () => {
            cancelled++;
        } }).continue();
        expect(selected).toEqual([game.bob]);
        expect(cancelled).toBe(1);
        expect(game.menus).toEqual([]);
    });

    it('creates a player-choice menu with live enabled-state callbacks', () => {
        const { game } = fixture();
        let enabled = false;
        const selected: Player[] = [];
        const prompt = new ChoosePlayerPrompt<Card, Player, Game>(game, game.alice, { enabled: () => enabled, onSelect: player => selected.push(player) });
        prompt.continue();
        const button = game.menus[0].properties.activePrompt.buttons![0];
        if(typeof button.disabled !== 'function') {
            throw new Error('Expected a live button predicate');
        }
        expect(button.disabled()).toBe(true);
        enabled = true;
        expect(button.disabled()).toBe(false);
        expect(prompt.selectPlayer(game.alice, 'unknown')).toBe(false);
        expect(prompt.selectPlayer(game.alice, 'Bob')).toBe(true);
        expect(selected).toEqual([game.bob]);
    });

    it('filters opponent choices with the choosing player and context, then resolves the opponent field', () => {
        const { game, context } = fixture();
        const definition = AbilityChoosePlayerDefinition.create<Card, Player, Context>({ chooseOpponent: (player, ctx) => player.name === 'Bob' && ctx.round === 1 })!;
        expect(definition.eligibleChoices(context)).toEqual([game.bob]);
        expect(context.choosingPlayer).toBe(game.alice);
        const result = definition.resolve(context);
        const step = game.queued[0];
        if(typeof step === 'function') {
            throw new Error('Expected an instantiated player prompt');
        }
        step.continue();
        expect(result.value).toBe(game.bob);
        expect(context.opponent).toBe(game.bob);
        expect(context.chosenPlayer).toBeUndefined();
    });

    it('resolves chosen players separately and cancels an unresolved menu choice', () => {
        const { game, context } = fixture();
        const definition = AbilityChoosePlayerDefinition.create<Card, Player, Context>({ choosePlayer: true })!;
        const result = definition.resolve(context);
        const step = game.queued[0];
        if(!(step instanceof ChoosePlayerPrompt)) {
            throw new Error('Expected a player prompt');
        }
        step.selectPlayer(game.alice, 'Bob');
        expect(result.value).toBe(game.bob);
        expect(context.chosenPlayer).toBe(game.bob);
        const other = definition.resolve(context);
        const secondStep = game.queued[1];
        if(!(secondStep instanceof ChoosePlayerPrompt)) {
            throw new Error('Expected a player prompt');
        }
        secondStep.cancel();
        expect(other.cancelled).toBe(true);
        expect(other.resolved).toBe(true);
        expect(other.value).toBeNull();
        expect(AbilityChoosePlayerDefinition.create<Card, Player, Context>({ choosePlayer: false })).toBeNull();
    });

    it('queues per-player targeting in first-player order without sharing results', () => {
        const { game, context } = fixture();
        const target = AbilityTarget.create<Card, Player, Context, 'victim'>('victim', { choosingPlayer: 'each', cardCondition: { controller: 'current' } });
        const results = target.resolve(context);
        expect(game.selections).toEqual([]);
        expect(results.map(result => result.choosingPlayer)).toEqual([game.alice, game.bob]);
        game.drain();
        expect(game.selections.map(prompt => prompt.player)).toEqual([game.alice, game.bob]);
        expect(game.selections.map(prompt => prompt.chooser)).toEqual([game.alice, game.bob]);
        game.selections[0].onSelect(game.alice, game.allCards[0]);
        expect(results[0].value).toBe(game.allCards[0]);
        expect(results[1].resolved).toBe(false);
    });

    it('preserves conditional and filtered choosing-player rules', () => {
        const { game, context } = fixture();
        const legal = AbilityTarget.create<Card, Player, Context>('target', { choosingPlayer: 'thisIfLegal' });
        expect(legal.getChoosingPlayers(context)).toEqual([game.alice]);
        game.alice.cheatin = true;
        expect(legal.getChoosingPlayers(context)).toEqual([game.bob]);
        const shootout = AbilityTarget.create<Card, Player, Context>('target', { choosingPlayer: 'thisIfShootout' });
        expect(shootout.getChoosingPlayers(context)).toEqual([game.bob]);
        game.shootout = {};
        expect(shootout.getChoosingPlayers(context)).toEqual([game.alice]);
        expect(AbilityTarget.create<Card, Player, Context>('target', { choosingPlayer: 'eachOpponent' }).getChoosingPlayers(context)).toEqual([game.bob]);
        expect(AbilityTarget.create<Card, Player, Context>('target', { choosingPlayer: player => player.name === 'Bob' }).getChoosingPlayers(context)).toEqual([game.bob]);
    });

    it('rejects unavailable if-able targets without opening a card prompt', () => {
        const { game, context } = fixture();
        const target = AbilityTarget.create<Card, Player, Context>('target', { ifAble: true, cardCondition: () => false });
        expect(target.canResolve(context)).toBe(true);
        const result = target.resolve(context)[0];
        game.drain();
        expect(result.resolved).toBe(true);
        expect(result.value).toBeNull();
        expect(result.cancelled).toBe(false);
        expect(game.selections).toEqual([]);
    });

    it('distinguishes cancelling required targets from skipping if-able targets', () => {
        const { game, context } = fixture();
        const required = AbilityTarget.create<Card, Player, Context>('target', {}).resolve(context)[0];
        game.drain();
        game.selections[0].onCancel();
        expect(required.cancelled).toBe(true);
        const optional = AbilityTarget.create<Card, Player, Context>('target', { ifAble: true }).resolve(context)[0];
        game.drain();
        game.selections[1].onCancel();
        expect(optional.cancelled).toBe(false);
        expect(optional.resolved).toBe(true);
        expect(optional.value).toBeNull();
    });

    it('auto-resolves townsquare and home targets with their exact card identities', () => {
        const { game, context } = fixture();
        const town = AbilityTarget.create<Card, Player, Context>('target', { cardType: 'townsquare' }).resolve(context)[0];
        const home = AbilityTarget.create<Card, Player, Context>('target', { cardType: 'currentHome' }).resolve(context)[0];
        game.drain();
        expect(town.value).toBe(game.townsquare.locationCard);
        expect(home.value).toBe(game.alice.outfit);
        expect(game.selections).toEqual([]);
    });

    it('offers the Town Square location button and resolves it through the menu callback', () => {
        const { game, context } = fixture();
        const result = AbilityTarget.create<Card, Player, Context>('target', { cardType: 'location' }).resolve(context)[0];
        game.drain();
        expect(game.selections[0].buttons).toEqual([{ text: 'Town Square' }]);
        game.selections[0].onMenuCommand();
        expect(result.value).toBe(game.townsquare.locationCard);
    });

    it('uses the appropriate empty/selected message callback for array selections', () => {
        const { game, context } = fixture();
        const messages: string[] = [];
        const target = AbilityTarget.create<Card, Player, Context>('target', {
            multiSelect: true, messages: { noneSelected: () => {
                messages.push('none');
            }, selected: () => {
                messages.push('selected');
            } }
        });
        const result = target.resolve(context)[0];
        game.drain();
        game.selections[0].onSelect(game.alice, []);
        expect(result.value).toEqual([]);
        game.selections[0].onSelect(game.alice, game.allCards);
        expect(result.value).toBe(game.allCards);
        expect(messages).toEqual(['none', 'selected']);
    });
});
