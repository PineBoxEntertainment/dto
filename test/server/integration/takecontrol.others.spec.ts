import {dude} from '../../helpers/assertions.js';
import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Game = require('../../../server/game/game.js');
import type Player = require('../../../server/game/player.js');
interface Fixture extends IntegrationContext { tommy: DrawCard; barton: DrawCard; context: {game: Game; player: Player; source: DrawCard}; }
import GameActions = require('../../../server/game/GameActions/index.js');

describe('Taking control of a dude through a game action', function(this: Fixture) {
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
            this.context = {game: this.game, player: this.player1Object, source: this.tommy};
            this.game.resolveGameAction(GameActions.takeControl({card: this.barton,
                player: this.player1Object, context: this.context}), this.context);
            this.game.continue();
        });

        it('transfers controller and card collections while retaining ownership', function(this: Fixture) {
            expect(this.barton.controller).toBe(this.player1Object);
            expect(this.barton.owner).toBe(this.player2Object);
            expect(this.player1Object.cardsInPlay).toContain(this.barton);
            expect(this.player2Object.cardsInPlay).not.toContain(this.barton);
            expect(this.player1Object.allCards).toContain(this.barton);
            expect(this.player2Object.allCards).not.toContain(this.barton);
        });

        describe('when the controlled dude is aced', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.game.resolveGameAction(GameActions.aceCard({card: this.barton}), this.context);
                this.game.continue();
            });

            it('returns control to the owner', function(this: Fixture) {
                expect(this.barton.controller).toBe(this.player2Object);
                expect(this.player1Object.allCards).not.toContain(this.barton);
                expect(this.player2Object.allCards).toContain(this.barton);
            });

            it('puts the dude in the owner\'s Boot Hill', function(this: Fixture) {
                expect(this.barton.location).toBe('dead pile');
                expect(this.player2Object.deadPile).toContain(this.barton);
                expect(this.player1Object.deadPile).not.toContain(this.barton);
                expect(this.player1Object.cardsInPlay).not.toContain(this.barton);
            });
        });
    });
});
