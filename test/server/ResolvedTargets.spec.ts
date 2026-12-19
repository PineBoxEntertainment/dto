interface Fixture { targets: ResolvedTargets<{target: string}, string>; choice1: AbilityChoiceSelection<string, string, 'target'>; choice2: AbilityChoiceSelection<string, string, 'target'>; }
import ResolvedTargets = require('../../server/game/gamesteps/ResolvedTargets');
import AbilityChoiceSelection = require('../../server/game/AbilityChoiceSelection');

describe('ResolvedTargets', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.targets = new ResolvedTargets<{target: string}, string>();
    });

    describe('getTargets()', function(this: Fixture) {
        describe('when the targeting type is "select"', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const choice = new AbilityChoiceSelection({
                    name: 'target',
                    choosingPlayer: 'PLAYER',
                    eligibleChoices: ['a', 'b'],
                    targetingType: 'select'
                });
                choice.resolve('b');
                this.targets.setSelections([choice]);
            });

            it('does not include it', function(this: Fixture) {
                expect(this.targets.getTargets()).toEqual([]);
            });
        });

        describe('when the targeting type is "choose"', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.choice1 = new AbilityChoiceSelection({
                    name: 'target',
                    choosingPlayer: 'PLAYER',
                    eligibleChoices: ['a', 'b'],
                    targetingType: 'choose'
                });
                this.choice2 = new AbilityChoiceSelection({
                    name: 'target',
                    choosingPlayer: 'PLAYER',
                    eligibleChoices: ['a', 'b'],
                    targetingType: 'choose'
                });

                this.choice1.resolve('b');
            });

            describe('and the choice was rejected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.choice2.reject();
                    this.targets.setSelections([this.choice1, this.choice2]);
                });

                it('excludes the value', function(this: Fixture) {
                    expect(this.targets.getTargets()).toEqual(['b']);
                });
            });

            describe('and the choice has not been resolved', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.targets.setSelections([this.choice1, this.choice2]);
                });

                it('excludes the value', function(this: Fixture) {
                    expect(this.targets.getTargets()).toEqual(['b']);
                });
            });

            describe('and the choice has been resovled', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.choice2.resolve('a');
                    this.targets.setSelections([this.choice1, this.choice2]);
                });

                it('excludes the value', function(this: Fixture) {
                    expect(this.targets.getTargets()).toEqual(['b', 'a']);
                });
            });
        });
    });
});
