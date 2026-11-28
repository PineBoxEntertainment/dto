import {spyObject, type SpyMethods} from '../helpers/spies.js';
interface Fixture { cardSpy: SpyMethods<'getType' | 'isInLeaderPosse' | 'isInOpposingPosse' | 'isParticipating' | 'isUnique' | 'isWanted' | 'hasKeyword'> & {game: {shootout?: object}; controller: {equals(other: unknown): boolean}}; context: {player: {equals(other: unknown): boolean}}; controller: {equals(other: unknown): boolean}; matcher: ReturnType<typeof CardMatcher.createAttachmentMatcher>; }
import CardMatcher = require('../../server/game/CardMatcher.js');

describe('CardMatcher', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.cardSpy = Object.assign(spyObject('card', ['getType', 'isInLeaderPosse', 'isInOpposingPosse', 'isParticipating', 'isUnique', 'isWanted', 'hasKeyword']), {game: {}, controller: {equals: () => false}});
    });

    describe('.isMatch', function(this: Fixture) {
        describe('in leader posse', function(this: Fixture) {
            it('returns true if the card is in leader posse', function(this: Fixture) {
                this.cardSpy.isInLeaderPosse.and.returnValue(true);
                expect(CardMatcher.isMatch(this.cardSpy, { inLeaderPosse: true })).toBe(true);
            });

            it('returns false if the card is not in leader posse', function(this: Fixture) {
                this.cardSpy.isInLeaderPosse.and.returnValue(false);
                expect(CardMatcher.isMatch(this.cardSpy, { inLeaderPosse: true })).toBe(false);
            });
        });

        describe('in opposing posse', function(this: Fixture) {
            it('returns true if the card is in opposing posse', function(this: Fixture) {
                this.cardSpy.isInOpposingPosse.and.returnValue(true);
                expect(CardMatcher.isMatch(this.cardSpy, { inOpposingPosse: true })).toBe(true);
            });

            it('returns false if the card is not in opposing posse', function(this: Fixture) {
                this.cardSpy.isInOpposingPosse.and.returnValue(false);
                expect(CardMatcher.isMatch(this.cardSpy, { inOpposingPosse: true })).toBe(false);
            });
        });

        describe('participating', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.game = { shootout: {}};
            });
            it('returns true if the card is participating', function(this: Fixture) {
                this.cardSpy.isParticipating.and.returnValue(true);
                expect(CardMatcher.isMatch(this.cardSpy, { participating: true })).toBe(true);
            });

            it('returns false if the card is not participating', function(this: Fixture) {
                this.cardSpy.isParticipating.and.returnValue(false);
                expect(CardMatcher.isMatch(this.cardSpy, { participating: true })).toBe(false);
            });

            describe('shootout is null', function(this: Fixture) {
                it('returns false if the card is participating', function(this: Fixture) {
                    this.cardSpy.game = {};
                    expect(CardMatcher.isMatch(this.cardSpy, { participating: true })).toBe(true);
                });
            });
        });

        describe('wanted', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('dude');
            });
            it('returns true if the card is wanted', function(this: Fixture) {
                this.cardSpy.isWanted.and.returnValue(true);
                expect(CardMatcher.isMatch(this.cardSpy, { wanted: true })).toBe(true);
            });

            it('returns false if the card is not wanted', function(this: Fixture) {
                this.cardSpy.isWanted.and.returnValue(false);
                expect(CardMatcher.isMatch(this.cardSpy, { wanted: true })).toBe(false);
            });

            it('returns false if the card is not dude', function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('deed');
                expect(CardMatcher.isMatch(this.cardSpy, { wanted: true })).toBe(false);
            });
        });
    });

    describe('createAttachmentMatcher', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            const controller = { equals: (p: unknown) => p === controller };
            this.context = { player: controller };
            this.cardSpy.controller = controller;
            this.cardSpy.getType.and.returnValue('dude');
        });

        describe('defaults', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.matcher = CardMatcher.createAttachmentMatcher({});
            });

            it('should match dudes', function(this: Fixture) {
                expect(this.matcher(this.cardSpy, this.context)).toBe(true);
            });

            it('should not match non-dudes', function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('deed');
                expect(this.matcher(this.cardSpy, this.context)).toBe(false);
            });
        });

        describe('controller', function(this: Fixture) {
            describe('when a specific value', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.controller = { equals: (p: unknown) => p === this.controller };
                    this.matcher = CardMatcher.createAttachmentMatcher({ controller: this.controller });
                });

                it('should return true when it matches', function(this: Fixture) {
                    this.cardSpy.controller = this.controller;
                    expect(this.matcher(this.cardSpy, this.context)).toBe(true);
                });

                it('should return false when it does not match', function(this: Fixture) {
                    this.cardSpy.controller = { equals: (p: unknown) => p === this.cardSpy.controller };
                    expect(this.matcher(this.cardSpy, this.context)).toBe(false);
                });
            });

            describe('when the value is \'current\'', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.matcher = CardMatcher.createAttachmentMatcher({ controller: 'current' });
                });

                it('should return true when the controller is the same as the context player', function(this: Fixture) {
                    this.cardSpy.controller = this.context.player;
                    expect(this.matcher(this.cardSpy, this.context)).toBe(true);
                });

                it('should return false when the controller is different from the context player', function(this: Fixture) {
                    this.cardSpy.controller = { equals: (p: unknown) => p === this.cardSpy.controller };
                    expect(this.matcher(this.cardSpy, this.context)).toBe(false);
                });
            });

            describe('when the value is \'opponent\'', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.matcher = CardMatcher.createAttachmentMatcher({ controller: 'opponent' });
                });

                it('should return false when the controller is the same as the context player', function(this: Fixture) {
                    this.cardSpy.controller = this.context.player;
                    expect(this.matcher(this.cardSpy, this.context)).toBe(false);
                });

                it('should return true when the controller is different from the context player', function(this: Fixture) {
                    this.cardSpy.controller = { equals: (p: unknown) => p === this.cardSpy.controller };
                    expect(this.matcher(this.cardSpy, this.context)).toBe(true);
                });
            });
        });
    });
});
