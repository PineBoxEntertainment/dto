describe('Doomtown setup phase', function() {
    integration(function() {
        beforeEach(function() {
            this.player1.selectDeck(this.buildDeck({outfitTitle: 'Law Dogs',
                cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden'], startingTitles: ['Jake Smiley']}));
            this.startGame();
        });

        it('places the selected starting dude at home and pays its cost before lowball', function() {
            const jake = this.player1.findCardByName('Jake Smiley', 'hand');
            const p = this.player1.player;
            const startingStash = p.outfit.wealth;
            expect(this.game.currentPhase).toBe('setup');
            this.flow.completeSetupPhase();
            expect(this.game.currentPhase).toBe('gambling');
            expect(jake.location).toBe('play area');
            expect(jake.gamelocation).toBe(p.outfit.uuid);
            expect(jake.controller).toBe(p);
            expect(jake.booted).toBe(false);
            // Lowball antes immediately after setup.
            expect(p.ghostrock).toBe(startingStash - jake.getPrintedCost() - 1);
            expect(p.readyToStart).toBe(true);
        });
    });
});
