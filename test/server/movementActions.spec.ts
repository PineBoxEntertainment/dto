import {spiedGame, spiedPlayer, spiedDude} from '../helpers/fixtures.js';
import {shootout} from '../helpers/shootout.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DudeCard from '../../server/game/dudecard.js';
import type Shootout from '../../server/game/gamesteps/shootout.js';
import type {MovementOptions} from '../../server/game/types/movementActions.js';
interface Fixture {
    shootout: WithSpies<Shootout, 'isJob' | 'addToPosse' | 'removeFromPosse' | 'isBreakinAndEnterin'>;
    game: WithSpies<Game, 'raiseEvent'>;
    controller: WithSpies<Player, 'equals' | 'bootCard'>;
    card: WithSpies<DudeCard, 'canJoinWithoutBooting' | 'allowGameAction' | 'requirementsToJoinPosse' | 'moveToShootoutLocation'>;
}
import Move = require('../../server/game/GameActions/MoveDude');
import Home = require('../../server/game/GameActions/SendHome');
import Join = require('../../server/game/GameActions/JoinPosse');
import Leave = require('../../server/game/GameActions/RemoveFromPosse');

describe('Movement action lifecycle', function(this: Fixture) {
    it('normalizes card-effect move options in place and preserves explicit false flags', function(this: Fixture) {
        const options: MovementOptions = {needToBoot: false, allowBooted: false};
        expect(Move.getDefaultOptions(options)).toBe(options);
        expect(options).toEqual({isCardEffect: true, moveType: 'default', needToBoot: false, allowBooted: false, reason: 'default'});
    });

    it('retains unnormalized non-card-effect move options', function(this: Fixture) {
        const options = {isCardEffect: false};
        expect(Move.getDefaultOptions(options)).toBe(options);
        expect(options).toEqual({isCardEffect: false});
    });

    it('normalizes send-home options in place with independent boot and posse flags', function(this: Fixture) {
        const options: MovementOptions = {needToBoot: false, fromPosse: false};
        expect(Home.getDefaultOptions(options)).toBe(options);
        expect(options.needToBoot).toBe(false);
        expect(options.fromPosse).toBe(false);
        expect(options.moveType).toBe('toHome');
        expect(options.allowBooted).toBe(true);
    });

    it('removes a dude from the shootout captured when its event was created', function(this: Fixture) {
        const card = spiedDude([]);
        const game = card.game;
        const original = spyMethods(shootout(game, card), ['removeFromPosse']);
        const replacement = spyMethods(shootout(game, card), ['removeFromPosse']);
        game.shootout = original;
        const event = Leave.createEvent({card});
        card.game.shootout = replacement;
        event.executeHandler();
        expect(original.removeFromPosse).toHaveBeenCalledWith(card);
        expect(replacement.removeFromPosse).not.toHaveBeenCalled();
    });

    beforeEach(function(this: Fixture) {
        this.game = spiedGame(['raiseEvent']);
        this.controller = spiedPlayer(['equals', 'bootCard']);
        this.card = spiedDude(['canJoinWithoutBooting', 'allowGameAction', 'requirementsToJoinPosse', 'moveToShootoutLocation']);
        this.card.game = this.game;
        this.card.controller = this.controller;
        this.shootout = spyMethods(shootout(this.game, this.card), ['isJob', 'addToPosse', 'removeFromPosse', 'isBreakinAndEnterin']);
        this.shootout.isJob.and.returnValue(true);
        this.game.shootout = this.shootout;
    });

    it('stops joining a job posse when required booting is forbidden', function(this: Fixture) {
        this.card.requirementsToJoinPosse.and.returnValue({canJoin: true, needToBoot: true});
        this.card.allowGameAction.and.returnValue(false);
        const event = Join.createEvent({card: this.card, options: {isCardEffect: false}});
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onDudeJoiningPosse', jasmine.any(Object));
        event.executeHandler();
        expect(this.shootout.addToPosse).not.toHaveBeenCalled();
        expect(this.controller.bootCard).not.toHaveBeenCalled();
    });

    it('removes a newly joined dude if moving into the shootout fails', function(this: Fixture) {
        this.card.allowGameAction.and.returnValue(true);
        this.card.moveToShootoutLocation.and.returnValue(false);
        const event = Join.createEvent({card: this.card});
        event.executeHandler();
        expect(this.shootout.addToPosse).toHaveBeenCalledWith(this.card);
        expect(this.shootout.removeFromPosse).toHaveBeenCalledWith(this.card);
        expect(this.game.raiseEvent.calls.count()).toBe(1);
    });
});
