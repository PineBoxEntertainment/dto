const EventEmitter = require('events');
const Effects = require('../../server/game/effects.js');
const Dude = require('../../server/game/dudecard.js');
const Location = require('../../server/game/locationcard.js');

describe('Effect factory compatibility', function() {
    beforeEach(function() {
        this.game = new EventEmitter();
        this.game.raiseEvent = jasmine.createSpy('raise');
        this.player = {name: 'player', game: this.game, outfit: {uuid: 'home'}, equals: player => player === this.player};
        this.dude = new Dude(this.player, {code: 'dude', type_code: 'dude', rank: 5, bullets: 2, influence: 1, shooter: 'Draw'});
        this.context = {game: this.game, source: this.dude, player: this.player};
    });

    it('creates and removes a stud source even with an initially empty context', function() {
        const context = {};
        const effect = Effects.setAsStud();
        effect.apply(this.dude, context);
        expect(context.source.uuid).toEqual(jasmine.any(String));
        expect(this.dude.isStud()).toBe(true);
        effect.unapply(this.dude, context);
        expect(this.dude.isStud()).toBe(false);
    });

    it('restores an unlimited nullable bullet maximum', function() {
        expect(this.dude.maxBullets).toBeNull();
        const effect = Effects.setMaxBullets(1);
        effect.apply(this.dude, this.context);
        expect(this.dude.maxBullets).toBe(1);
        effect.unapply(this.dude, this.context);
        expect(this.dude.maxBullets).toBeNull();
        expect(this.context.setMaxBullets[this.dude.uuid]).toBeUndefined();
    });

    it('preserves undefined-stat arithmetic when setting a numeric value', function() {
        this.dude.value = undefined;
        const effect = Effects.setValue(8);
        effect.apply(this.dude, this.context);
        expect(Number.isNaN(this.context.changeAmount[this.dude.uuid])).toBe(true);
        expect(Number.isNaN(this.dude.value)).toBe(true);
    });

    it('keeps dynamic modifiers separate for each target and reverses the latest amount', function() {
        const other = new Dude(this.player, {code: 'other', type_code: 'dude', rank: 7});
        let amount = 2;
        const effect = Effects.dynamicValue(() => amount);
        effect.apply(this.dude, this.context);
        effect.apply(other, this.context);
        amount = 4;
        effect.reapply(this.dude, this.context);
        expect(this.dude.value).toBe(9);
        expect(other.value).toBe(9);
        effect.unapply(this.dude, this.context);
        expect(this.dude.value).toBe(5);
        expect(other.value).toBe(9);
        effect.unapply(other, this.context);
        expect(other.value).toBe(7);
    });

    it('keeps movement restrictions tied to controller and card-effect origin', function() {
        const effect = Effects.cannotBeMovedViaCardEffects('opponent');
        effect.apply(this.dude, this.context);
        const restriction = this.context.restrictions[this.dude.uuid][0];
        const opponent = {};
        const ability = {playTypePlayed: () => 'noon', isCardAbility: () => true};
        expect(restriction.isMatch('moveDude', {player: opponent, ability}, this.player)).toBe(true);
        expect(restriction.isMatch('moveDude', {player: this.player, ability}, this.player)).toBe(false);
        expect(restriction.isMatch('moveDude', {player: opponent}, this.player)).toBeFalsy();
        effect.unapply(this.dude, this.context);
        expect(this.context.restrictions[this.dude.uuid]).toBeUndefined();
    });

    it('preserves the source identity and optional condition for card options', function() {
        const source = {uuid: 'option-source'};
        const effect = Effects.canJoinWhileBooted(source, context => context.allowed);
        effect.apply(this.dude);
        expect(this.dude.options.contains('canJoinWhileBooted', {allowed: true})).toBe(true);
        expect(this.dude.options.contains('canJoinWhileBooted', {allowed: false})).toBe(false);
        effect.unapply(this.dude);
        expect(this.dude.options.contains('canJoinWhileBooted', {allowed: true})).toBe(false);
    });

    it('preserves the dynamic production recipient and resets it to null on expiration', function() {
        const location = new Location(this.player, {code: 'deed', type_code: 'deed'});
        const receiver = {name: 'receiver'};
        const effect = Effects.productionToBeReceivedBy(() => receiver);
        effect.apply(location);
        expect(location.productionToBeReceivedBy).toBe(receiver);
        effect.unapply(location);
        expect(location.productionToBeReceivedBy).toBeNull();
    });

    it('adds and removes a separate shootout restriction', function() {
        const shootout = jasmine.createSpyObj('shootout', ['addAbilityRestriction', 'removeAbilityRestriction']);
        const effect = Effects.cannotBringDudesIntoPosse('opponent');
        expect(effect.targetType).toBe('shootout');
        effect.apply(shootout);
        const restriction = shootout.addAbilityRestriction.calls.mostRecent().args[0];
        effect.unapply(shootout);
        expect(shootout.removeAbilityRestriction).toHaveBeenCalledWith(restriction);
    });
});
