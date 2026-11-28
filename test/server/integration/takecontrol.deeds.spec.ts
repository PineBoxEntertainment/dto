import {dude} from '../../helpers/assertions.js';
import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture extends IntegrationContext { deed: DrawCard; tommy: DrawCard; barton: DrawCard; }
describe('Deed control from occupants', function(this: Fixture) {
    integration({numOfPlayers: 2}, function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player1.selectDeck(this.buildDeck({outfitTitle: 'Law Dogs',
                cardTitles: ['Law Dogs', 'Tommy Harden', 'General Store'], startingTitles: ['Tommy Harden']}));
            this.player2.selectDeck(this.buildDeck({outfitTitle: 'The Sloane Gang',
                cardTitles: ['The Sloane Gang', 'Barton Everest'], startingTitles: ['Barton Everest']}));
            this.startGame();
            this.skipToHighNoonPhase();
            this.deed = this.player1.findCardByName('General Store');
            this.tommy = this.player1.findCardByName('Tommy Harden', 'play area');
            this.barton = this.player2.findCardByName('Barton Everest', 'play area');
            this.player1.dragCard(this.deed, 'hand');
            this.player1.dragCard(this.deed, 'play area');
            this.player1.clickPrompt('No');
            this.player1.clickPrompt('Left');
        });

        it('gives the deed to an opposing occupant and returns it to its owner on a tie', function(this: Fixture) {
            expect(this.deed.controller).toBe(this.player1.player);
            this.player2.moveDude(this.barton, this.deed.uuid);
            expect(this.deed.controller).toBe(this.player2.player);
            this.player1.moveDude(this.tommy, this.deed.uuid);
            expect(this.deed.controller).toBe(this.player1.player);
            this.player1.moveDude(this.tommy, this.player1.player.requireOutfit().uuid);
            expect(this.deed.controller).toBe(this.player2.player);
            // The opposing dude booted to move across streets; unboot it
            // before attempting another normal move.
            this.barton.toggleUnBoot(this.player2.player);
            this.player2.moveDude(this.barton, this.player2.player.requireOutfit().uuid);
            expect(this.deed.controller).toBe(this.player1.player);
        });
    });
});
