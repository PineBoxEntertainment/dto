import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture extends IntegrationContext { jake: DrawCard; tommy: DrawCard; revolver: DrawCard; shotgun: DrawCard; }
describe('attachments', function(this: Fixture) {
    integration(function(this: Fixture) {
        describe('when an attachment is placed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden', 'Pearl-Handled Revolver', 'Shotgun'],
                    startingTitles: ['Jake Smiley', 'Tommy Harden']
                });
                this.player1.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();

                [this.jake] = this.player1.filterCardsByName('Jake Smiley', 'play area');
                [this.tommy] = this.player1.filterCardsByName('Tommy Harden', 'play area');
                this.revolver = this.player1.filterCardsByName('Pearl-Handled Revolver')[0];
                this.shotgun = this.player1.filterCardsByName('Shotgun')[0];
                this.player1.dragCard(this.shotgun, 'hand');
                this.player1.dragCard(this.revolver, 'hand');

                this.player1.clickMenu(this.shotgun, 'Shoppin\' play');
                this.player1.clickCard(this.tommy, 'play area');
                this.player1.clickMenu(this.revolver, 'Shoppin\' play');
                this.player1.clickCard(this.jake, 'play area');
            });

            it('should apply the attachment effect', function(this: Fixture) {
                expect(this.tommy.bullets).toBe(2);
                expect(this.jake.isStud()).toBe(true);
            });
        });

        describe('when an attachment exceeds the weapon limit', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden', 'Pearl-Handled Revolver', 'Shotgun'],
                    startingTitles: ['Jake Smiley', 'Tommy Harden']
                });
                this.player1.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();

                [this.tommy] = this.player1.filterCardsByName('Tommy Harden', 'play area');
                this.revolver = this.player1.filterCardsByName('Pearl-Handled Revolver')[0];
                this.shotgun = this.player1.filterCardsByName('Shotgun')[0];
                this.player1.dragCard(this.shotgun, 'hand');
                this.player1.dragCard(this.revolver, 'hand');

                this.player1.clickMenu(this.shotgun, 'Shoppin\' play');
                this.player1.clickCard(this.tommy, 'play area');
                this.player1.clickMenu(this.revolver, 'Shoppin\' play');
                this.player1.clickCard(this.tommy, 'play area');
                expect(this.player1).toHavePrompt('Select weapon(s) to discard down to limit 1');
                this.player1.clickCard(this.shotgun);
                this.player1.clickPrompt('Done');
            });

            it('should discard the attachment', function(this: Fixture) {
                expect(this.shotgun.location).toBe('discard pile');
                expect(this.tommy.attachments).not.toContain(this.shotgun);
            });
        });

        describe('when the card an attachment is placed on leaves play', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Jake Smiley', 'Tommy Harden', 'Shotgun'],
                    startingTitles: ['Jake Smiley', 'Tommy Harden']
                });
                this.player1.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();

                [this.tommy] = this.player1.filterCardsByName('Tommy Harden', 'play area');
                this.shotgun = this.player1.filterCardsByName('Shotgun')[0];
                this.player1.dragCard(this.shotgun, 'hand');

                this.player1.clickMenu(this.shotgun, 'Shoppin\' play');
                this.player1.clickCard(this.tommy, 'play area');

                this.player1.dragCard(this.tommy, 'dead pile');
            });

            it('should place the attachment in discard', function(this: Fixture) {
                expect(this.shotgun.location).toBe('discard pile');
                expect(this.player1.player.discardPile).toContain(this.shotgun);
            });
        });
    });
});
