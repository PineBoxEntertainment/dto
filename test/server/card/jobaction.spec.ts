import {spiedGame, spiedPlayer, spiedDude} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import {actionContext} from '../../helpers/actionContext.js';
import {immediateEvent} from '../../helpers/immediateEvent.js';

import Event = require('../../../server/game/event.js');
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';
import type TownsquareCard from '../../../server/game/townsquarecard.js';
import type {StandardPlayContext} from '../../../server/game/types/standardPlay.js';

type Action = JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
type Properties = ConstructorParameters<typeof JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>>[2];
interface Fixture {
    gameSpy: WithSpies<Game, 'raiseEvent' | 'resolveGameAction' | 'promptForSelect' | 'addMessage'>;
    playerSpy: WithSpies<Player, 'canTrigger'>;
    jobCardSpy: WithSpies<DudeCard, 'isAnyBlank' | 'getType' | 'hasKeyword'>;
    leaderSpy: WithSpies<DudeCard, 'getType' | 'hasKeyword'>;
    markSpy: WithSpies<DudeCard, 'getType' | 'hasKeyword'>;
    handlerSpy: jasmine.Spy;
    properties: Properties;
    context: StandardPlayContext;
    player: Player;
    action: Action;
}
import JobAction = require('../../../server/game/jobaction.js');

describe('JobAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['raiseEvent', 'resolveGameAction', 'promptForSelect', 'addMessage']);
        this.gameSpy.resolveGameAction.and.returnValue(new Event('resolved', {}));
        this.gameSpy.currentPhase = 'high noon';

        this.playerSpy = spiedPlayer(['canTrigger']);
        this.playerSpy.canTrigger.and.returnValue(true);

        this.jobCardSpy = spiedDude(['isAnyBlank', 'getType', 'hasKeyword']);
        this.leaderSpy = spiedDude(['getType', 'hasKeyword']);
        this.markSpy = spiedDude(['getType', 'hasKeyword']);
        this.handlerSpy = jasmine.createSpy('handler');

        this.gameSpy.raiseEvent.and.callFake(immediateEvent);

        this.properties = {
            title: 'Do the thing',
            handler: this.handlerSpy,
            onSuccess: () => true
        };
    });

    describe('constructor', function(this: Fixture) {
        describe('onSuccess', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.context = actionContext(this.gameSpy, this.playerSpy, this.jobCardSpy);
            });

            describe('when onSuccess is missing', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    Reflect.deleteProperty(this.properties, 'onSuccess');
                });

                it('should throw an error', function(this: Fixture) {
                    expect(() => {
                        new JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.jobCardSpy, this.properties);
                    }).toThrow();
                });
            });
        });
    });

    describe('executeHandler()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = this.playerSpy;
            this.jobCardSpy.controller = this.player;
            this.jobCardSpy.location = 'play area';
            this.context = actionContext(this.gameSpy, this.player, this.jobCardSpy);
            this.context.target = this.markSpy;
            this.context.ability = new JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.jobCardSpy, this.properties);
        });

        describe('leader selection', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.jobCardSpy, this.properties);
                this.action.startJob = jasmine.createSpy('startJob');
            });

            describe('for job action on dude card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.jobCardSpy.getType.and.returnValue('dude');
                    this.action.executeHandler(this.context);
                });

                it('should select dude as leader', function(this: Fixture) {
                    expect(this.action.startJob).toHaveBeenCalledWith(this.jobCardSpy, this.markSpy, this.context);
                });
            });

            describe('for action job card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.jobCardSpy.getType.and.returnValue('action');
                    this.action.executeHandler(this.context);
                });

                it('should prompt for job leader', function(this: Fixture) {
                    expect(this.gameSpy.promptForSelect).toHaveBeenCalled();
                });
            });
        });

        describe('setResult()', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.action = new JobAction<DrawCard | TownsquareCard, Player, Game, string, DrawCard>(this.gameSpy, this.jobCardSpy, this.properties);
                this.action.onSuccess = jasmine.createSpy('onSuccess');
                this.action.onFail = jasmine.createSpy('onFail');
                this.action.statusRecorded = false;
            });

            describe('when setting result as successful', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.action.setResult(true, { mark: this.markSpy, leader: this.leaderSpy });
                });

                it('should call onSuccess', function(this: Fixture) {
                    expect(this.action.onSuccess).toHaveBeenCalled();
                });
            });

            describe('when setting result as not successful', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.action.setResult(false, { mark: this.markSpy, leader: this.leaderSpy });
                });

                it('should call onSuccess', function(this: Fixture) {
                    expect(this.action.onFail).toHaveBeenCalled();
                });
            });
        });
    });
});
