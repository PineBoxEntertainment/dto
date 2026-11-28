import Matcher = require('../../server/game/Matcher.js');
import CardMatcher = require('../../server/game/CardMatcher.js');
import CardSelector = require('../../server/game/CardSelector.js');
import SingleCardSelector = require('../../server/game/CardSelectors/SingleCardSelector.js');
import UpToXCardSelector = require('../../server/game/CardSelectors/UpToXCardSelector.js');
import UnlimitedCardSelector = require('../../server/game/CardSelectors/UnlimitedCardSelector.js');
import MaxStatCardSelector = require('../../server/game/CardSelectors/MaxStatCardSelector.js');
import type { SelectableCard, SelectionContext, ActionNames, ActionCombination } from '../../server/game/types/selectors.js';

function player(id: string) {
    return { id, equals(other: unknown): boolean {
        return typeof other === 'object' && other !== null && 'id' in other && other.id === id;
    } };
}
class Card implements SelectableCard {
    type = 'dude';
    title = 'A dude';
    location = 'play area';
    booted = false;
    facedown = false;
    parent?: Card;
    attachments: Card[] = [];
    game: { shootout?: object | null } = {};
    keywords = ['weapon', 'gadget'];
    stat = 2;
    wanted = false;
    participating = false;
    blocked = new Set<string>();
    checks: (ActionNames | ActionCombination)[] = [];
    constructor(public controller = player('Alice')) {}
    getType() {
        return this.type;
    }
    hasKeyword(keyword: string) {
        return this.keywords.includes(keyword);
    }
    isUnique() {
        return true;
    }
    isInLeaderPosse() {
        return false;
    }
    isInOpposingPosse() {
        return true;
    }
    isParticipating() {
        return this.participating;
    }
    isWanted() {
        return this.wanted;
    }
    allowGameAction(action: ActionNames | ActionCombination, _context: unknown) {
        this.checks.push(action);
        return typeof action !== 'string' || !this.blocked.has(action);
    }
}
type Context = SelectionContext<Card> & { player: ReturnType<typeof player>; source: Card };
function fixture() {
    const alice = player('Alice');
    const bob = player('Bob');
    const cards = [new Card(alice), new Card(alice), new Card(bob), new Card(bob)];
    const town = new Card(player('game'));
    town.type = 'townsquare';
    const context: Context = {
        player: alice, source: cards[0],
        game: { allCards: cards, townsquare: { locationCard: town }, getPlayers: () => [alice, bob] }
    };
    return { cards, town, context, alice, bob };
}

describe('Typed card matching and selection', () => {
    it('distinguishes missing, empty, false, and null match values', () => {
        expect(Matcher.containsValue(undefined, false)).toBe(true);
        expect(Matcher.containsValue(false, true)).toBe(false);
        expect(Matcher.containsValue(null, undefined)).toBe(false);
        expect(Matcher.anyValue([], () => true)).toBe(false);
        expect(Matcher.allValues([], () => false)).toBe(true);
        let called = false;
        expect(Matcher.allValues(undefined, () => {
            called = true; return false;
        })).toBe(true);
        expect(called).toBe(false);
    });

    it('matches keyword sets, parent identity, and recursive exclusions', () => {
        const { cards } = fixture();
        cards[0].parent = cards[1];
        expect(CardMatcher.isMatch(cards[0], { keyword: ['horse', 'weapon'], allKeywords: ['gadget', 'weapon'], parent: cards[1] })).toBe(true);
        expect(CardMatcher.isMatch(cards[0], { allKeywords: ['horse', 'weapon'] })).toBe(false);
        expect(CardMatcher.isMatch(cards[0], { parent: cards[2] })).toBe(false);
        expect(CardMatcher.isMatch(cards[0], { not: { not: { type: 'dude' } } })).toBe(true);
        expect(CardMatcher.isMatch(cards[0], { not: [{ booted: true }, { type: 'dude' }] })).toBe(true);
    });

    it('retains function matcher identity and typed context arguments', () => {
        const { cards, context } = fixture();
        const predicate = (card: Card, ctx: Context) => card === ctx.source;
        const matcher = CardMatcher.createMatcher(predicate);
        expect(matcher).toBe(predicate);
        expect(matcher(cards[0], context)).toBe(true);
        expect(matcher(cards[1], context)).toBe(false);
    });

    it('matches controller identities, current, opponent, and any', () => {
        const { cards, context, bob } = fixture();
        expect(CardMatcher.createMatcher<Card, Context>({ controller: 'current' })(cards[0], context)).toBe(true);
        expect(CardMatcher.createMatcher<Card, Context>({ controller: 'opponent' })(cards[0], context)).toBe(false);
        expect(CardMatcher.createMatcher<Card, Context>({ controller: ['current', bob] })(cards[2], context)).toBe(true);
        expect(CardMatcher.createMatcher<Card, Context>({ controller: 'any' })(cards[2], context)).toBe(true);
    });

    it('keeps townsquare property bypass while checking controller and condition', () => {
        const { town, context } = fixture();
        expect(CardMatcher.createMatcher<Card, Context>({ type: 'dude', wanted: true })(town, context)).toBe(true);
        expect(CardMatcher.createMatcher<Card, Context>({ controller: 'current' })(town, context)).toBe(false);
        expect(CardMatcher.createMatcher<Card, Context>({ condition: () => false })(town, context)).toBe(false);
    });

    it('defaults attachments to dudes and preserves the attachment condition contract', () => {
        const { cards, context } = fixture();
        const matcher = CardMatcher.createAttachmentMatcher<Card, Context>({ controller: 'current', condition: () => false });
        // Attachment matchers historically inspect properties/controller, not the extra condition callback.
        expect(matcher(cards[0], context)).toBe(true);
        expect(matcher(cards[2], context)).toBe(false);
        cards[0].type = 'deed';
        expect(matcher(cards[0], context)).toBe(false);
    });

    it('keeps participation unrestricted outside shootouts', () => {
        const { cards } = fixture();
        expect(CardMatcher.isMatch(cards[0], { participating: true })).toBe(true);
        cards[0].game.shootout = {};
        expect(CardMatcher.isMatch(cards[0], { participating: true })).toBe(false);
        cards[0].participating = true;
        expect(CardMatcher.isMatch(cards[0], { participating: true })).toBe(true);
    });

    it('infers modes and respects explicit mode and multiSelect', () => {
        expect(CardSelector.for()).toEqual(jasmine.any(SingleCardSelector));
        expect(CardSelector.for({ multiSelect: true })).toEqual(jasmine.any(UpToXCardSelector));
        expect(CardSelector.for({ numCards: 0 })).toEqual(jasmine.any(UnlimitedCardSelector));
        expect(CardSelector.for({ numCards: 3 })).toEqual(jasmine.any(UpToXCardSelector));
        expect(CardSelector.for({ numCards: 3, mode: 'single' })).toEqual(jasmine.any(SingleCardSelector));
        expect(CardSelector.for<Card, Context>({ cardStat: card => card.stat, maxStat: () => 5 })).toEqual(jasmine.any(MaxStatCardSelector));
    });

    it('rejects unknown modes and malformed max-stat properties from unchecked callers', () => {
        expect(() => Reflect.apply(CardSelector.for, CardSelector, [{ mode: 'constructor' }])).toThrowError('Unknown card selector mode of constructor');
        expect(() => Reflect.apply(CardSelector.for, CardSelector, [{ mode: 'unknown' }])).toThrowError('Unknown card selector mode of unknown');
        expect(() => Reflect.apply(CardSelector.for, CardSelector, [{ mode: 'maxStat', maxStat: () => 2 }])).toThrowError(/requires cardStat/);
    });

    it('formats single selections as a card, including empty selections', () => {
        const { cards } = fixture();
        const selector = CardSelector.for<Card, Context>({ mode: 'single', numCards: 9 });
        expect(selector.formatSelectParam([])).toBeUndefined();
        expect(selector.formatSelectParam(cards)).toBe(cards[0]);
        expect(selector.hasReachedLimit([cards[0]])).toBe(true);
        expect(selector.automaticFireOnSelect()).toBe(true);
    });

    it('passes the selected-card list to predicates and resets it when omitted', () => {
        const { cards, context } = fixture();
        const selector = CardSelector.for<Card, Context>({ cardCondition: (card, ctx) => !ctx.selectedCards!.includes(card) });
        expect(selector.canTarget(cards[0], context, [cards[0]])).toBe(false);
        expect(context.selectedCards).toEqual([cards[0]]);
        expect(selector.canTarget(cards[0], context)).toBe(true);
        expect(context.selectedCards).toEqual([]);
    });

    it('filters eligible targets and detects lack of targets', () => {
        const { cards, context } = fixture();
        const selector = CardSelector.for<Card, Context>({ cardType: 'dude', cardCondition: { controller: 'opponent', booted: false } });
        expect(selector.getEligibleTargets(context)).toEqual(cards.slice(2));
        cards[2].booted = cards[3].booted = true;
        expect(selector.hasEnoughTargets(context)).toBe(false);
    });

    it('checks target immunity before actions and skips immunity for non-card effects', () => {
        const { cards, context } = fixture();
        const selector = CardSelector.for<Card, Context>({ gameAction: 'boot' });
        cards[0].blocked.add('target');
        expect(selector.canTarget(cards[0], context)).toBe(false);
        expect(cards[0].checks).toEqual(['target']);
        cards[0].checks = [];
        expect(CardSelector.for<Card, Context>({ isCardEffect: false }).canTarget(cards[0], context)).toBe(true);
        expect(cards[0].checks).toEqual([]);
    });

    it('checks action arrays and compound alternatives with short circuiting', () => {
        const { cards, context } = fixture();
        cards[0].blocked.add('ace');
        expect(CardSelector.for<Card, Context>({ gameAction: ['boot', 'ace'] }).canTarget(cards[0], context)).toBe(false);
        cards[0].checks = [];
        const action = { or: ['ace', 'boot'], and: 'moveDude' };
        expect(CardSelector.for<Card, Context>({ gameAction: action }).canTarget(cards[0], context)).toBe(true);
        expect(cards[0].checks).toEqual(['target', 'ace', 'boot', 'moveDude']);
        expect(action.and).toEqual(['moveDude']);
        // Preserve the engine's existing and-only rule until a separate behavior change.
        expect(CardSelector.for<Card, Context>({ gameAction: { and: 'boot' } }).canTarget(cards[0], context)).toBe(false);
    });

    it('passes dynamic action names and arrays to the existing immunity API', () => {
        const { cards, context } = fixture();
        const actions = ['boot', 'moveDude'];
        expect(CardSelector.for<Card, Context>({ gameAction: (card, ctx) => card === ctx.source ? actions : 'ace' }).canTarget(cards[0], context)).toBe(true);
        expect(cards[0].checks).toEqual(['target', actions]);
    });

    it('uses exact limits without treating partially filled optional selections as complete', () => {
        const { cards, context } = fixture();
        const selector = CardSelector.for<Card, Context>({ mode: 'exactly', numCards: 2, optional: true });
        expect(selector.hasEnoughSelected([])).toBe(true);
        expect(selector.hasEnoughSelected([cards[0]])).toBe(false);
        expect(selector.hasEnoughSelected(cards.slice(0, 2))).toBe(true);
        expect(selector.hasReachedLimit(cards)).toBe(true);
        const required = CardSelector.for<Card, Context>({ mode: 'exactly', numCards: 5 });
        expect(required.hasEnoughTargets(context)).toBe(false);
        expect(selector.formatSelectParam(cards)).toBe(cards);
    });

    it('uses up-to and unlimited selection semantics', () => {
        const { cards } = fixture();
        const limited = CardSelector.for<Card, Context>({ numCards: 2 });
        expect(limited.hasEnoughSelected([])).toBe(false);
        expect(limited.hasEnoughSelected([cards[0]])).toBe(true);
        expect(limited.hasReachedLimit(cards.slice(0, 2))).toBe(true);
        expect(CardSelector.for({ numCards: 0 }).hasReachedLimit(cards)).toBe(false);
        expect(CardSelector.for({ optional: true }).hasEnoughSelected([])).toBe(true);
    });

    it('enforces per-player limits and checks sufficient targets for every player', () => {
        const { cards, context } = fixture();
        const selector = CardSelector.for<Card, Context>({ mode: 'eachPlayer', numCards: 1 });
        expect(selector.canTarget(cards[1], context, [cards[0]])).toBe(false);
        expect(selector.canTarget(cards[2], context, [cards[0]])).toBe(true);
        expect(selector.hasEnoughSelected([cards[0]], 2)).toBe(false);
        expect(selector.hasEnoughSelected([cards[0], cards[2]], 2)).toBe(true);
        expect(selector.hasReachedLimit([cards[0], cards[2]], 2)).toBe(true);
        expect(selector.hasEnoughTargets(context)).toBe(true);
        context.game.allCards = cards.slice(0, 2);
        expect(selector.hasEnoughTargets(context)).toBe(false);
    });

    it('evaluates maximum stats dynamically and limits aggregate selection', () => {
        const { cards, context } = fixture();
        let maximum = 5;
        const selector = CardSelector.for<Card, Context>({ cardStat: card => card.stat, maxStat: () => maximum });
        cards[2].stat = 6;
        expect(selector.canTarget(cards[2], context)).toBe(false);
        expect(selector.wouldExceedLimit([cards[0], cards[1]], cards[3])).toBe(true);
        expect(selector.hasReachedLimit([cards[0], cards[1]])).toBe(false);
        maximum = 4;
        expect(selector.hasReachedLimit([cards[0], cards[1]])).toBe(true);
    });

    it('expands locations, preserves special condition callbacks, and permits empty special targets', () => {
        const { cards, town, context } = fixture();
        cards[0].type = 'deed';
        cards[1].type = 'outfit';
        const selector = CardSelector.for<Card, Context>({ cardType: 'location', cardCondition: { condition: card => card !== cards[1] } });
        expect(selector.cardType).toEqual(['location', 'townsquare', 'deed', 'outfit']);
        expect(selector.canTarget(town, context)).toBe(true);
        expect(selector.getEligibleTargets(context)).toEqual([cards[0]]);
        context.game.allCards = [];
        expect(selector.hasEnoughTargets(context)).toBe(true);
        expect(CardSelector.for<Card, Context>({ cardType: 'currentHome' }).hasEnoughTargets(context)).toBe(true);
    });

    it('compares controller identities for grouped selections', () => {
        const { cards } = fixture();
        const selector = CardSelector.for<Card, Context>({ singleController: true });
        expect(selector.checkForSingleController(undefined, cards[2])).toBe(true);
        expect(selector.checkForSingleController([cards[0]], new Card(player('Alice')))).toBe(true);
        expect(selector.checkForSingleController([cards[0]], cards[2])).toBe(false);
    });
});
