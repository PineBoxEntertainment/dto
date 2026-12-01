import {spyObject, type SpyMethods} from '../helpers/spies.js';
interface Fixture { outputterSpy: SpyMethods<'addMessage' | 'addAlert'>; context: {player: string; source: string; target: string; opponent: string; chosenPlayer: string; currentTargetSelection?: {choosingPlayer: string; value: string; name: string}}; message: AbilityMessage; }
import AbilityMessage = require('../../server/game/AbilityMessage');

describe('AbilityMessage', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.outputterSpy = spyObject('outputter', ['addMessage', 'addAlert']);
        this.context = {
            player: 'PLAYER_OBJ',
            source: 'SOURCE_OBJ',
            target: 'TARGET_OBJ',
            opponent: 'OPPONENT_OBJ',
            chosenPlayer: 'CHOSEN_PLAYER_OBJ'
        };
    });

    describe('.create()', function(this: Fixture) {
        describe('when nothing is passed in', function(this: Fixture) {
            it('creates a nullable message', function(this: Fixture) {
                const message = AbilityMessage.create(null);
                message.output(this.outputterSpy, this.context);

                expect(this.outputterSpy.addMessage).not.toHaveBeenCalled();
            });
        });

        describe('when a function is passed', function(this: Fixture) {
            it('creates an object that wraps the function', function(this: Fixture) {
                const spy = jasmine.createSpy('outputFunc');
                const message = AbilityMessage.create(spy);
                message.output(this.outputterSpy, this.context);

                expect(spy).toHaveBeenCalledWith(this.context);
            });
        });

        describe('when just a format string is passed', function(this: Fixture) {
            it('creates a message with the specified format and no extra args', function(this: Fixture) {
                const message = AbilityMessage.create('{player} uses {source} to kill {target}');
                message.output(this.outputterSpy, this.context);

                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to kill {2}', 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ');
            });

            it('replaces all instances of the format argument', function(this: Fixture) {
                const message = AbilityMessage.create('{player} uses {source} to kneel {source}');
                message.output(this.outputterSpy, this.context);

                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to kneel {1}', 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ');
            });
        });

        describe('when a property object is passed', function(this: Fixture) {
            it('creates a message with the specified properties', function(this: Fixture) {
                const message = AbilityMessage.create({
                    format: '{player} uses {source} to place {target} in {targetOwner}\'s discard pile',
                    args: {
                        targetOwner: () => 'TARGET_OWNER_OBJ'
                    }
                });
                message.output(this.outputterSpy, this.context);

                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to place {2} in {3}\'s discard pile', 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ', 'TARGET_OWNER_OBJ');
            });
        });
    });

    describe('constructor', function(this: Fixture) {
        describe('when the format includes arguments that are not passed', function(this: Fixture) {
            it('throws an exception', function(this: Fixture) {
                expect(function(this: Fixture) {
                    new AbilityMessage({
                        format: '{player} does {foo}',
                        args: {
                        }
                    });
                }).toThrow();
            });
        });
    });

    describe('output()', function(this: Fixture) {
        describe('when there are no additional args', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{player} uses {source} to kill {target}'
                });
                this.message.output(this.outputterSpy, this.context);
            });

            it('translates named arguments to their numeric values', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to kill {2}', jasmine.anything(), jasmine.anything(), jasmine.anything());
            });

            it('passes the arguments in the correct order', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith(jasmine.any(String), 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ');
            });
        });

        describe('when {opponent} is used', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{player} uses {source} to look at {opponent}\'s hand'
                });
                this.message.output(this.outputterSpy, this.context);
            });

            it('translates named arguments to their numeric values', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to look at {3}\'s hand', jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
            });

            it('passes the arguments in the correct order', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith(jasmine.any(String), 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ', 'OPPONENT_OBJ');
            });
        });

        describe('when {chosenPlayer} is used', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{player} uses {source} to look at {chosenPlayer}\'s hand'
                });
                this.message.output(this.outputterSpy, this.context);
            });

            it('translates named arguments to their numeric values', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to look at {3}\'s hand', jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
            });

            it('passes the arguments in the correct order', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith(jasmine.any(String), 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ', 'CHOSEN_PLAYER_OBJ');
            });
        });

        describe('when there are target selection arguments', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{targetSelection.choosingPlayer} chooses {targetSelection.value} to {targetSelection.name}'
                });
                this.context.currentTargetSelection = {
                    choosingPlayer: 'SELECTION_CHOOSING_PLAYER',
                    value: 'SELECTION_VALUE',
                    name: 'SELECTION_NAME'
                };
                this.message.output(this.outputterSpy, this.context);
            });

            it('translates selection arguments to their numeric values', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{3} chooses {4} to {5}', jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
            });

            it('passes the arguments in the correct order', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith(jasmine.any(String), 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ', 'SELECTION_CHOOSING_PLAYER', 'SELECTION_VALUE', 'SELECTION_NAME');
            });
        });

        describe('when there are additional args', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{player} uses {source} to place {target} in {targetOwner}\'s {targetLocation}',
                    args: {
                        targetLocation: () => 'TARGET_LOCATION_OBJ',
                        targetOwner: () => 'TARGET_OWNER_OBJ'
                    }
                });
                this.message.output(this.outputterSpy, this.context);
            });

            it('translates named arguments to their numeric values', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith('{0} uses {1} to place {2} in {4}\'s {3}', jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
            });

            it('passes the arguments in the correct order', function(this: Fixture) {
                expect(this.outputterSpy.addMessage).toHaveBeenCalledWith(jasmine.any(String), 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ', 'TARGET_LOCATION_OBJ', 'TARGET_OWNER_OBJ');
            });
        });

        describe('when the type property is sent', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.message = new AbilityMessage({
                    format: '{player} uses {source} to kill {target}',
                    type: 'danger'
                });
                this.message.output(this.outputterSpy, this.context);
            });

            it('uses the addAlert method', function(this: Fixture) {
                expect(this.outputterSpy.addAlert).toHaveBeenCalledWith('danger', '{0} uses {1} to kill {2}', 'PLAYER_OBJ', 'SOURCE_OBJ', 'TARGET_OBJ');
            });
        });
    });
});
