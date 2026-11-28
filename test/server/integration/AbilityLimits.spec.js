describe('ability limits', function() {
    integration({ numOfPlayers: 2 }, function() {
        describe('when an ability has a limit', function() {
            beforeEach(function() {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Jake Smiley'],
                    cardCodes: ['07009'],
                    startingTitles: ['Jake Smiley', 'Jacqueline Isham']
                });
                this.player1.selectDeck(deck);
                this.player2.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();

                [this.jake] = this.player1.filterCardsByName('Jake Smiley', 'play area');
                [this.jacqueline] = this.player2.filterCardsByName('Jacqueline Isham', 'play area');

                this.player1.moveDude(this.jake, 'townsquare');
                this.player2.moveDude(this.jacqueline, 'townsquare');

                this.player1.clickMenu(this.jake, 'Call Out');
                this.player1.clickCard(this.jacqueline, 'play area');

                this.player2.clickPrompt('Accept Callout');

                this.player1.clickPrompt('Done');
                this.player2.clickPrompt('Done');

                this.player2.clickCard(this.jacqueline, 'play area');
                this.removeFromPosse(this.jake);
                this.completeShootoutPlaysStep();
                this.player2.clickPrompt('Pass');

                this.player1.clickMenu(this.jake, 'Call Out');
                this.player1.clickCard(this.jacqueline, 'play area');

                this.player2.clickPrompt('Accept Callout');

                this.player1.clickPrompt('Done');
                this.player2.clickPrompt('Done');
            });

            it('should allow multiple reactions for repeat react', function() {
                expect(this.player2).toAllowAbilityTrigger('Jacqueline Isham');
            });

            //TODO M2 add here some card with react on shootout start that is not repeatable
        });

        describe('when a non repeatable ability is canceled', function() {
            beforeEach(function() {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Allie Hensman', 'Jake Smiley'],
                    startingTitles: ['Allie Hensman', 'Jake Smiley']
                });
                this.player1.selectDeck(deck);
                this.player2.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();
                this.allie = this.player1.findCardByName('Allie Hensman', 'play area');
                this.action = this.allie.abilities.actions.find(action => action.title === 'Allie Hensman');
                this.originalControl = this.allie.control;
                // Isolate the resolver's response to an actual cancellation,
                // without coupling this scenario to a second card's costs.
                this.game.beforeEventHandlers.onAbilityResolutionStarted = [{
                    condition: event => event.ability === this.action,
                    handler: event => event.ability.cancel(true),
                    useOnce: true
                }];
                this.player1.clickMenu(this.allie, 'Use ability');
            });

            it('should not allow the ability to be triggered again', function() {
                const menu = this.allie.getMenu(this.player1Object).find(item => item.text === 'Use ability');
                expect(menu.disabled).toBe(true);
                expect(this.action.usage.isUsed()).toBe(true);
                expect(this.action.execute(this.player1Object)).toBe(false);
            });

            it('does not execute the effect or pay the boot cost', function() {
                expect(this.allie.control).toBe(this.originalControl);
                expect(this.allie.booted).toBe(false);
            });

            it('cleans up the cancellation flag and ability context', function() {
                expect(this.action.cancelled).toBe(false);
                expect(this.game.currentAbilityContext.resolutionStage).toBe('framework');
            });

            it('allows the ability again after its round usage resets', function() {
                this.game.emit('onRoundEnded', {});
                const menu = this.allie.getMenu(this.player1Object).find(item => item.text === 'Use ability');
                expect(menu.disabled).toBe(false);
                expect(this.action.usage.isUsed()).toBe(false);
            });
        });
    });
});
