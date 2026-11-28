import {spiedGame, spiedPlayer, spiedDude} from '../../helpers/fixtures.js';
import {type WithSpies} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type DudeCard from '../../../server/game/dudecard.js';

interface Fixture {
    gameSpy: Game;
    playerSpy: WithSpies<Player, 'discardCard' | 'moveCard' | 'putIntoPlay' | 'aceCard' | 'equals'>;
    cardSpy: WithSpies<DudeCard, 'allowGameAction' | 'getType' | 'equals'>;
    executeForLocation(targetLocation: string): void;
}
import ChooseYesNoPrompt = require('../../../server/game/gamesteps/ChooseYesNoPrompt');
import DropCommand = require('../../../server/game/ServerCommands/DropCommand');

describe('DropCommand', () => {
    describe('execute()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.gameSpy = spiedGame(['addAlert', 'queueStep', 'isSolo']);
            this.playerSpy = spiedPlayer(['discardCard', 'moveCard', 'putIntoPlay', 'aceCard', 'equals']);
            this.playerSpy.equals.and.returnValue(true);

            this.cardSpy = spiedDude(['allowGameAction', 'getType', 'equals']);
            this.cardSpy.allowGameAction.and.returnValue(true);
            this.cardSpy.controller = this.cardSpy.owner = this.playerSpy;
            this.cardSpy.getType.and.returnValue('character');
            this.cardSpy.location = 'hand';

            this.executeForLocation = (targetLocation: string) => {
                let command = new DropCommand(this.gameSpy, this.playerSpy, this.cardSpy, targetLocation, 'gamelocation');
                command.execute();
            };
        });

        describe('when dragging a card to play area', function(this: Fixture) {
            for(let type of ['goods', 'dude', 'deed']) {
                describe(`when the card is a ${type}`, function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.getType.and.returnValue(type);

                        this.executeForLocation('play area');
                    });

                    it('should add the card to the play area', function(this: Fixture) {
                        expect(this.gameSpy.queueStep).toHaveBeenCalledWith(jasmine.any(ChooseYesNoPrompt));
                    });
                });
            }

            describe('when the card is in hand and an event', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardSpy.getType.and.returnValue('action');

                    this.executeForLocation('play area');
                });

                it('should not add the card to the play area', function(this: Fixture) {
                    expect(this.playerSpy.putIntoPlay).not.toHaveBeenCalled();
                });
            });
        });

        describe('when dragging a card to the dead pile', function(this: Fixture) {
            for(let type of ['goods', 'action', 'deed']) {
                describe(`when the card is a ${type}`, function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.getType.and.returnValue(type);

                        this.executeForLocation('dead pile');
                    });

                    it('should not move the card', function(this: Fixture) {
                        expect(this.playerSpy.moveCard).toHaveBeenCalled();
                    });
                });
            }

            describe('when the card is a dude', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardSpy.getType.and.returnValue('dude');
                });

                describe('and the character is not in play', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.location = 'hand';

                        this.executeForLocation('dead pile');
                    });

                    it('should move the card directly', function(this: Fixture) {
                        expect(this.playerSpy.moveCard).toHaveBeenCalledWith(this.cardSpy, 'dead pile');
                    });

                    it('should not ace the card', function(this: Fixture) {
                        expect(this.playerSpy.aceCard).not.toHaveBeenCalled();
                    });
                });

                describe('and the character is in play', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.location = 'play area';

                        this.executeForLocation('dead pile');
                    });

                    it('should ace the dude', function(this: Fixture) {
                        expect(this.playerSpy.aceCard).toHaveBeenCalledWith(this.cardSpy, jasmine.objectContaining({ force: true }), jasmine.objectContaining({ game: this.gameSpy, player: this.playerSpy }));
                    });
                });
            });
        });

        describe('when dragging a card to the discard pile', function(this: Fixture) {
            for(let type of ['goods', 'dude', 'action', 'deed']) {
                describe(`when the card is a ${type}`, function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.getType.and.returnValue(type);
                    });

                    describe('and it is not in play', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.cardSpy.location = 'dead pile';
                            this.executeForLocation('discard pile');
                        });

                        it('should move the card directly', function(this: Fixture) {
                            expect(this.playerSpy.moveCard).toHaveBeenCalledWith(this.cardSpy, 'discard pile');
                        });

                        it('should not discard the card', function(this: Fixture) {
                            expect(this.playerSpy.discardCard).not.toHaveBeenCalled();
                        });
                    });

                    describe('and it is in play', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.cardSpy.location = 'play area';
                            this.executeForLocation('discard pile');
                        });

                        it('should discard the card', function(this: Fixture) {
                            expect(this.playerSpy.discardCard).toHaveBeenCalledWith(this.cardSpy, jasmine.objectContaining({ force: true }), jasmine.objectContaining({ game: this.gameSpy, player: this.playerSpy }));
                        });
                    });
                });
            }
        });

        describe('when dragging a card to the deck', function(this: Fixture) {
            for(let type of ['goods', 'dude', 'action', 'deed']) {
                describe(`when the card is a ${type}`, function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.cardSpy.getType.and.returnValue(type);

                        this.executeForLocation('draw deck');
                    });

                    it('should discard the card', function(this: Fixture) {
                        expect(this.playerSpy.moveCard).toHaveBeenCalledWith(this.cardSpy, 'draw deck');
                    });
                });
            }
        });
    });
});
