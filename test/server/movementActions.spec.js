const Move = require('../../server/game/GameActions/MoveDude');
const Home = require('../../server/game/GameActions/SendHome');
const Join = require('../../server/game/GameActions/JoinPosse');
const Leave = require('../../server/game/GameActions/RemoveFromPosse');

describe('Movement action lifecycle', function() {
    it('normalizes card-effect move options in place and preserves explicit false flags', function() {
        const options = {needToBoot: false, allowBooted: false};
        expect(Move.getDefaultOptions(options)).toBe(options);
        expect(options).toEqual({isCardEffect: true, moveType: 'default', needToBoot: false, allowBooted: false, reason: 'default'});
    });

    it('retains unnormalized non-card-effect move options', function() {
        const options = {isCardEffect: false};
        expect(Move.getDefaultOptions(options)).toBe(options);
        expect(options).toEqual({isCardEffect: false});
    });

    it('normalizes send-home options in place with independent boot and posse flags', function() {
        const options = {needToBoot: false, fromPosse: false};
        expect(Home.getDefaultOptions(options)).toBe(options);
        expect(options.needToBoot).toBe(false);
        expect(options.fromPosse).toBe(false);
        expect(options.moveType).toBe('toHome');
        expect(options.allowBooted).toBe(true);
    });

    it('removes a dude from the shootout captured when its event was created', function() {
        const original = jasmine.createSpyObj('original', ['removeFromPosse']);
        const replacement = jasmine.createSpyObj('replacement', ['removeFromPosse']);
        const card = {game: {shootout: original}};
        const event = Leave.createEvent({card});
        card.game.shootout = replacement;
        event.executeHandler();
        expect(original.removeFromPosse).toHaveBeenCalledWith(card);
        expect(replacement.removeFromPosse).not.toHaveBeenCalled();
    });

    beforeEach(function() {
        this.shootout = jasmine.createSpyObj('shootout', ['isJob', 'addToPosse', 'removeFromPosse', 'isBreakinAndEnterin']);
        this.shootout.isJob.and.returnValue(true);
        this.game = jasmine.createSpyObj('game', ['raiseEvent']);
        this.game.shootout = this.shootout;
        this.controller = jasmine.createSpyObj('controller', ['equals', 'bootCard']);
        this.card = jasmine.createSpyObj('card', ['canJoinWithoutBooting', 'allowGameAction', 'requirementsToJoinPosse', 'moveToShootoutLocation']);
        this.card.game = this.game;
        this.card.controller = this.controller;
    });

    it('stops joining a job posse when required booting is forbidden', function() {
        this.card.requirementsToJoinPosse.and.returnValue({needToBoot: true});
        this.card.allowGameAction.and.returnValue(false);
        const event = Join.createEvent({card: this.card, options: {isCardEffect: false}});
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onDudeJoiningPosse', jasmine.any(Object));
        event.executeHandler();
        expect(this.shootout.addToPosse).not.toHaveBeenCalled();
        expect(this.controller.bootCard).not.toHaveBeenCalled();
    });

    it('removes a newly joined dude if moving into the shootout fails', function() {
        this.card.allowGameAction.and.returnValue(true);
        this.card.moveToShootoutLocation.and.returnValue(false);
        const event = Join.createEvent({card: this.card});
        event.executeHandler();
        expect(this.shootout.addToPosse).toHaveBeenCalledWith(this.card);
        expect(this.shootout.removeFromPosse).toHaveBeenCalledWith(this.card);
        expect(this.game.raiseEvent.calls.count()).toBe(1);
    });
});
