interface Fixture { owner: User; blockedUser: User; otherUser: User; game: PendingGame; }
import PendingGame = require('../../server/pendinggame');
import User = require('../../server/models/User');

describe('PendingGame', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.owner = new User({ username: 'test1', email: 'test1@example.invalid' });
        this.game = new PendingGame(this.owner, { name: 'Test', spectators: true });
    });

    describe('block list functionality', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.blockedUser = new User({ username: 'IHarassPeople', email: 'blocked@example.invalid' });
            this.owner.block(this.blockedUser);
        });

        it('should not allow a blocked user to join the game', function(this: Fixture) {
            this.game.join('2', this.blockedUser, '');
            expect(Object.values(this.game.getPlayersAndSpectators())).not.toContain(jasmine.objectContaining({ user: this.blockedUser }));
        });

        it('should not allow a blocked user to watch the game', function(this: Fixture) {
            this.game.watch('2', this.blockedUser, '');
            expect(Object.values(this.game.getPlayersAndSpectators())).not.toContain(jasmine.objectContaining({ user: this.blockedUser }));
        });
    });

    describe('isVisibleFor', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.otherUser = new User({ username: 'foo', email: 'foo@example.invalid' });
        });

        it('should return true by default', function(this: Fixture) {
            expect(this.game.isVisibleFor(this.otherUser)).toBe(true);
        });

        describe('when the owner blocks the other user', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.owner.block(this.otherUser);
            });

            it('should return false', function(this: Fixture) {
                expect(this.game.isVisibleFor(this.otherUser)).toBe(false);
            });
        });

        describe('when the other user blocks the owner', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.otherUser.block(this.owner);
            });

            it('should return false', function(this: Fixture) {
                expect(this.game.isVisibleFor(this.otherUser)).toBe(false);
            });
        });

        describe('when a joined player blocks the other user', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const playerUser = new User({ username: 'player', email: 'player@example.invalid' });
                playerUser.block(this.otherUser);
                this.game.addPlayer('1', playerUser);
            });

            it('should return false', function(this: Fixture) {
                expect(this.game.isVisibleFor(this.otherUser)).toBe(false);
            });
        });
    });
});
