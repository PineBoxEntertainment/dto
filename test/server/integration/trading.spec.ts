import {dude} from '../../helpers/assertions.js';
import type {IntegrationContext} from '../../helpers/integrationhelper.js';

interface Fixture extends IntegrationContext {  }
describe('Built-in trading and swapping goods', function(this: Fixture) {
    integration(function(this: Fixture) {
        it('trades a weapon and swaps the recipient’s weapon back through both selectors', function(this: Fixture) {
            this.player1.selectDeck(this.buildDeck({outfitTitle: 'Law Dogs',
                cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden', 'Shotgun', 'Pearl-Handled Revolver'],
                startingTitles: ['Jake Smiley', 'Tommy Harden']}));
            this.startGame();
            this.skipToHighNoonPhase();
            const tommy = this.player1.findCardByName('Tommy Harden', 'play area');
            const jake = this.player1.findCardByName('Jake Smiley', 'play area');
            const shotgun = this.player1.findCardByName('Shotgun');
            const revolver = this.player1.findCardByName('Pearl-Handled Revolver');
            this.player1.dragCard(shotgun, 'hand');
            this.player1.dragCard(revolver, 'hand');
            this.player1.clickMenu(shotgun, 'Shoppin\' play');
            this.player1.clickCard(tommy);
            this.player1.clickMenu(revolver, 'Shoppin\' play');
            this.player1.clickCard(jake);
            this.player1.clickMenu(tommy, 'Trade');
            this.player1.clickCard(shotgun);
            this.player1.clickPrompt('Done');
            expect(this.player1).toHavePrompt('Select dude to receive goods');
            this.player1.clickCard(jake);
            expect(this.player1).toHavePrompt('Select attachment(s) for swapping');
            this.player1.clickCard(revolver);
            this.player1.clickPrompt('Done');
            expect(shotgun.parent).toBe(jake);
            expect(revolver.parent).toBe(tommy);
            expect(shotgun.wasTraded?.()).toBe(true);
            expect(revolver.wasTraded?.()).toBe(true);
            expect(this.player1).toHavePrompt('Select another dude to trade goods from');
            this.player1.clickPrompt('Done');
            expect(this.game.currentPhase).toBe('high noon');
        });
    });
});
