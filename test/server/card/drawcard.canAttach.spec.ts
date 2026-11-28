import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';

import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';

interface Fixture {
    owner: Player;
    player: Player;
    targetCard: DrawCard;
    attachment: DrawCard;
    matcherSpy: jasmine.Spy
}
import DrawCard = require('../../../server/game/drawcard.js');

describe('DrawCard', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.owner = playerFixture(spiedGame(['raiseEvent']));
        this.player = this.owner;
    });

    describe('canAttach()', function(this: Fixture) {
        describe('when the card is an attachment', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.targetCard = new DrawCard(this.owner, { type_code: 'dude' });
                this.targetCard.location = 'play area';
                this.attachment = new DrawCard(this.owner, { type_code: 'goods' });
            });

            it('should return true', function(this: Fixture) {
                expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(true);
            });

            describe('when the target card is not a deed or dude', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    spyOn(this.targetCard, 'getType').and.returnValue('spell');
                });

                it('should return false', function(this: Fixture) {
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                });
            });

            describe('when custom restrictions are added', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.matcherSpy = jasmine.createSpy('matcher');
                    this.attachment.attachmentRestriction(this.matcherSpy);
                });

                it('should call the matcher', function(this: Fixture) {
                    this.attachment.canAttach(this.player, this.targetCard);
                    expect(this.matcherSpy).toHaveBeenCalledWith(this.targetCard, jasmine.objectContaining({ player: this.player }));
                });

                it('should return the result of the matcher', function(this: Fixture) {
                    this.matcherSpy.and.returnValue(true);
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(true);
                    this.matcherSpy.and.returnValue(false);
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                });
            });

            describe('when property restrictions use the card matcher', function(this: Fixture) {
                it('should check controller and card state using the attaching player context', function(this: Fixture) {
                    this.attachment.attachmentRestriction({ controller: 'current', booted: false });
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(true);
                    this.targetCard.booted = true;
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                    this.targetCard.booted = false;
                    this.targetCard.controller = playerFixture(this.owner.game, 'Opponent');
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                });

                it('should default to dudes while allowing an explicit target type override', function(this: Fixture) {
                    this.attachment.attachmentRestriction({ controller: 'current' });
                    spyOn(this.targetCard, 'getType').and.returnValue('deed');
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                    this.attachment.attachmentRestriction({ type: 'deed', controller: 'current' });
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(true);
                });

                it('should accept any matching restriction and reject when no alternatives match', function(this: Fixture) {
                    this.attachment.attachmentRestriction(
                        { controller: 'opponent' },
                        { controller: 'current', booted: false }
                    );
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(true);
                    this.targetCard.booted = true;
                    expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
                });
            });
        });

        describe('when the card is not an attachment', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.targetCard = new DrawCard(this.owner, { text: '' });
                this.attachment = new DrawCard(this.owner, { type_code: 'action' });
            });

            it('should return false', function(this: Fixture) {
                expect(this.attachment.canAttach(this.player, this.targetCard)).toBe(false);
            });
        });
    });
});
