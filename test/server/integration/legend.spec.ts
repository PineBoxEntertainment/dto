import {defined} from '../../helpers/assertions.js';
import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture extends IntegrationContext { father: DrawCard; tommy: DrawCard; barton: DrawCard; }
describe('Legend', function(this: Fixture) {
    integration({ numOfPlayers: 2 }, function(this: Fixture) {
        describe('card type', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck1 = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Father Tolarios', 'Tommy Harden'],
                    startingTitles: ['Father Tolarios', 'Tommy Harden'],
                    legendTitle: 'Doc Holliday'
                });
                const deck2 = this.buildDeck({
                    outfitTitle: 'The Sloane Gang',
                    cardTitles: ['The Sloane Gang', 'Barton Everest'],
                    startingTitles: ['Barton Everest']
                });
                this.player1.selectDeck(deck1);
                this.player2.selectDeck(deck2);
                this.startGame();
            });

            describe('on setup', function(this: Fixture) {
                it('should decrease wealth', function(this: Fixture) {
                    expect(this.player1.player.ghostrock).toBe(18);
                });

                it('should attach legend to outfit', function(this: Fixture) {
                    expect(this.player1.player.legend?.parent).toBe(this.player1.player.requireOutfit());
                });

                it('should move legend to "play area" location', function(this: Fixture) {
                    expect(this.player1.player.legend?.location).toBe('play area');
                });
            });

            describe('during play', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.skipToHighNoonPhase();

                    [this.father] = this.player1.filterCardsByName('Father Tolarios', 'play area');
                    [this.tommy] = this.player1.filterCardsByName('Tommy Harden', 'play area');
                    [this.barton] = this.player2.filterCardsByName('Barton Everest', 'play area');

                    this.player1.moveDude(this.father, 'townsquare');
                    this.player1.moveDude(this.tommy, 'townsquare');
                    this.player2.moveDude(this.barton, 'townsquare');
                });

                describe('if legend condition met', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.player1.clickMenu(this.tommy, 'Call Out');
                        this.player1.clickCard(this.barton, 'play area');
                        this.player2.clickPrompt('Accept Callout');
                    });

                    it('should apply effects', function(this: Fixture) {
                        expect(defined(this.game.shootout).leaderPosse.studBonus).toBe(-2);
                    });
                });

                describe('if legend condition is not met', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.player2.clickMenu(this.barton, 'Call Out');
                        this.player2.clickCard(this.father, 'play area');
                        this.player1.clickPrompt('Accept Callout');
                        this.player2.clickPrompt('Done');
                        this.player1.clickPrompt('Done');
                    });

                    it('should not apply effects', function(this: Fixture) {
                        expect(defined(this.game.shootout).leaderPosse.studBonus).toBe(0);
                    });

                    it('should have shootout ability enabled', function(this: Fixture) {
                        const items = defined(this.player1.player.legend).getMenu(this.player1.player).filter(item => item.text === 'Use ability');
                        expect(items[0].disabled).toBe(false);
                    });
                });
            });
        });
    });
});
