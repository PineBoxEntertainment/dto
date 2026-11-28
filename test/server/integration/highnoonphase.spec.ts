import {dude} from '../../helpers/assertions.js';
import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture extends IntegrationContext { tommy: DrawCard; barton: DrawCard; }
describe('High noon built-in dude actions', function(this: Fixture) {
    integration({numOfPlayers: 2}, function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player1.selectDeck(this.buildDeck({outfitTitle: 'Law Dogs',
                cardTitles: ['Law Dogs', 'Tommy Harden'], startingTitles: ['Tommy Harden']}));
            this.player2.selectDeck(this.buildDeck({outfitTitle: 'The Sloane Gang',
                cardTitles: ['The Sloane Gang', 'Barton Everest'], startingTitles: ['Barton Everest']}));
            this.startGame();
            this.skipToHighNoonPhase();
            this.tommy = this.player1.findCardByName('Tommy Harden', 'play area');
            this.barton = this.player2.findCardByName('Barton Everest', 'play area');
        });

        it('selects Town Square through the Move ability without booting from home', function(this: Fixture) {
            this.player1.clickMenu(this.tommy, 'Move');
            this.player1.clickPrompt('Town Square');
            expect(this.tommy.gamelocation).toBe('townsquare');
            expect(this.tommy.booted).toBe(false);
            expect(this.game.currentPhase).toBe('high noon');
        });

        it('refuses a callout and sends the opposing dude home booted', function(this: Fixture) {
            this.player1.moveDude(this.tommy, 'townsquare');
            this.player2.moveDude(this.barton, 'townsquare');
            this.player1.clickMenu(this.tommy, 'Call Out');
            this.player1.clickCard(this.barton);
            expect(this.player2).toHavePromptButton('Refuse Callout');
            this.player2.clickPrompt('Refuse Callout');
            expect(this.barton.gamelocation).toBe(this.player2.player.requireOutfit().uuid);
            expect(this.barton.booted).toBe(true);
            expect(this.game.shootout).toBeNull();
        });
    });
});
