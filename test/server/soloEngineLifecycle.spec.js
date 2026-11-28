const EventEmitter = require('events');
const Automaton = require('../../server/game/Solo/automaton.js');
const DudeCard = require('../../server/game/dudecard.js');
const DrawCard = require('../../server/game/drawcard.js');

describe('Solo engine compatibility', function() {
    beforeEach(function() {
        this.game = new EventEmitter();
        this.steps = [];
        Object.assign(this.game, {
            addMessage: jasmine.createSpy('message'), addAlert: jasmine.createSpy('alert'),
            queueSimpleStep: handler => this.steps.push(handler)
        });
        this.player = new Automaton(this.game, {username: 'automaton', settings: {timerSettings: {}}});
        this.player.outfit = {uuid: 'home'};
        this.archetype = this.player.decisionEngine;
        this.makeDude = (code, data = {}) => new DudeCard(this.player, Object.assign({code,
            type_code: 'dude', rank: 5, suit: 'Spades', bullets: 2, shooter: 'Stud', cost: 2, upkeep: 1}, data));
    });

    it('keeps exact discard refusal and forwards the original callback context', function() {
        const card = this.makeDude('one');
        this.player.hand = [card];
        spyOn(this.player, 'discardCards').and.callFake((cards, callback) => callback(cards));
        const callback = jasmine.createSpy('discard callback');
        const context = {};
        this.player.discardFromHand(2, callback, {discardExactly: true}, context);
        expect(this.player.discardCards).not.toHaveBeenCalled();
        this.player.discardFromHand(1, callback, {}, context);
        expect(callback).toHaveBeenCalledWith([card]);
        expect(this.player.discardCards.calls.mostRecent().args[3]).toBe(context);
    });

    it('retains the legacy lower-bullet choice among qualifying stud shooters', function() {
        const low = this.makeDude('low');
        const high = this.makeDude('high', {bullets: 4});
        expect(this.player.pickShooter([high, low])).toBe(low);
        expect(this.player.pickShooter([])).toBeUndefined();
    });

    it('retains target collection identities and sorting mutations', function() {
        const cards = [this.makeDude('first'), this.makeDude('second')];
        spyOn(this.archetype, 'targetPriorities').and.returnValue(() => cards.reverse());
        expect(this.player.orderByTargetPriority(cards, 'chooseLeader')).toBe(cards);
        expect(cards[0].code).toBe('second');
    });

    it('keeps the best single-redraw hand and discards cards outside its ranked five', function() {
        const stud = [2, 3, 4, 5, 7].map(value => this.makeDude('stud' + value, {rank: value}));
        const goodDraw = this.makeDude('straight', {rank: 6});
        const otherDraw = this.makeDude('other', {rank: 9});
        this.player.drawHand = stud.concat([goodDraw, otherDraw]);
        spyOn(this.player, 'discardCards');
        spyOn(this.player, 'drawCardsToDrawHand').and.callFake(number => ({
            isNull: () => false,
            thenExecute: handler => handler({cards: number === 5 ? stud : [goodDraw, otherDraw]})
        }));
        this.player.makeDrawHand(5, 2);
        const discarded = this.player.discardCards.calls.mostRecent().args[0];
        expect(discarded.map(card => card.code)).toEqual(['stud7', 'other']);
        expect(discarded).not.toContain(goodDraw);
    });

    it('performs all four joker suits and defers Boot Hill cleanup and shootout tracking reset', function() {
        const joker = new DrawCard(this.player, {code: 'joker', type_code: 'joker', value: 0, suit: ''});
        spyOn(this.player, 'moveCard');
        spyOn(this.archetype, 'performPullSteps');
        this.archetype.automatonPulls(joker, {name: 'high noon'});
        expect(this.archetype.performPullSteps.calls.allArgs()).toEqual([
            ['Hearts', 'high noon'], ['Spades', 'high noon'], ['Diams', 'high noon'], ['Clubs', 'high noon']
        ]);
        this.game.emit('onShootoutPhaseStarted');
        expect(this.archetype.shootoutStarted).toBe(true);
        this.steps.forEach(step => step());
        expect(this.player.moveCard).toHaveBeenCalledWith(joker, 'dead pile');
        expect(this.archetype.shootoutStarted).toBe(false);
    });

    it('awards recompense only after both play and ability attempts fail', function() {
        spyOn(this.archetype, 'automatonMove');
        spyOn(this.archetype, 'automatonPlayCard').and.returnValue(false);
        spyOn(this.archetype, 'automatonUseAbility').and.returnValue(false);
        spyOn(this.player, 'modifyGhostRock');
        this.archetype.performPullSteps('Clubs', 'high noon');
        expect(this.player.modifyGhostRock).not.toHaveBeenCalled();
        this.steps.forEach(step => step());
        expect(this.archetype.automatonPlayCard).toHaveBeenCalledWith('Clubs');
        expect(this.archetype.automatonUseAbility).toHaveBeenCalledWith('Clubs');
        expect(this.player.modifyGhostRock).toHaveBeenCalledWith(1);
    });

    it('suppresses remaining high-noon decisions when a shootout starts during movement', function() {
        spyOn(this.archetype, 'automatonMove').and.callFake(() => this.archetype.shootoutStarted = true);
        spyOn(this.archetype, 'automatonPlayCard');
        spyOn(this.archetype, 'automatonUseAbility');
        spyOn(this.player, 'modifyGhostRock');
        this.archetype.performPullSteps('Spades', 'high noon');
        this.steps.forEach(step => step());
        expect(this.archetype.automatonPlayCard).not.toHaveBeenCalled();
        expect(this.archetype.automatonUseAbility).not.toHaveBeenCalled();
        expect(this.player.modifyGhostRock).not.toHaveBeenCalled();
    });

    it('pays upkeep in combined-cost priority order and discards an unaffordable cheaper card', function() {
        const cheap = this.makeDude('cheap', {cost: 1, upkeep: 1});
        const expensive = this.makeDude('expensive', {cost: 5, upkeep: 3});
        this.player.ghostrock = 3;
        const cards = [cheap, expensive];
        expect(this.archetype.upkeepDiscardCards(cards)).toEqual([cheap]);
        expect(cards).toEqual([expensive, cheap]);
        expect(this.player.ghostrock).toBe(3);
    });

    it('prefers sending a harrowed casualty home and updates the same casualty summary', function() {
        const dude = this.makeDude('harrowed');
        spyOn(dude, 'hasKeyword').and.callFake(keyword => keyword === 'harrowed');
        spyOn(dude, 'coversCasualties').and.callFake(type => type === 'sendHome' ? 1 : 2);
        const context = {currentCasualtiesNum: 1, maxPossibleCasualties: 2, availableVictims: [dude]};
        expect(this.archetype.assignCasualties(context)).toEqual([{card: dude, type: 'sendHome', covered: 1}]);
        expect(context.currentCasualtiesNum).toBe(0);
        expect(context.availableVictims).toEqual([]);
    });
});
