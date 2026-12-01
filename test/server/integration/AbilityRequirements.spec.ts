import Event = require('../../../server/game/event.js');
import PlayWindow = require('../../../server/game/gamesteps/playwindow.js');
import type {IntegrationContext} from '../../helpers/integrationhelper.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Game = require('../../../server/game/game.js');
import type Player = require('../../../server/game/player.js');
interface Fixture extends IntegrationContext { jake: DrawCard; jacqueline: DrawCard; palace: DrawCard; reaction: DrawCard['abilities']['reactions'][number]; listenerCount: number; listenersAfterLeaving: number; }
describe('ability requirements', function(this: Fixture) {
    integration({ numOfPlayers: 2 }, function(this: Fixture) {
        describe('when an ability meets requirements after its triggering condition is fired', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck = this.buildDeck({
                    outfitTitle: 'Law Dogs',
                    cardTitles: ['Law Dogs', 'Jake Smiley', 'Jacqueline Isham'],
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

                this.player1.clickPrompt('Pass');
                this.player2.clickMenu(this.jacqueline, 'Call Out');
                this.player2.clickCard(this.jake, 'play area');

                this.player1.clickPrompt('Accept Callout');

                this.player2.clickPrompt('Done');
                this.player1.clickPrompt('Done');
            });

            it('should not prompt for the ability', function(this: Fixture) {
                expect(this.player2).not.toAllowAbilityTrigger('Jacqueline Isham');
            });
        });

        describe('when a non-repeatable reaction leaves and re-enters a playable area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const deck = this.buildDeck({outfitTitle: 'Law Dogs',
                    cardTitles: ['Pearly\'s Palace', 'Jake Smiley'], startingTitles: ['Jake Smiley']});
                this.player1.selectDeck(deck);
                this.player2.selectDeck(deck);
                this.startGame();
                this.skipToHighNoonPhase();
                this.palace = this.player1.findCardByName('Pearly\'s Palace');
                this.player1Object.moveCard(this.palace, 'play area');
                this.game.continue();
                this.reaction = this.palace.abilities.reactions[0];
                this.listenerCount = this.game.listenerCount('onPlayWindowOpened:reaction');
                this.reaction.incrementLimit();
                const playWindow = new PlayWindow<DrawCard, Player, Game>(this.game, 'shootout plays', 'Test play');
                spyOn(playWindow, 'makePlayOutOfOrder');
                const params = {playWindow};
                const context = this.reaction.createContext(new Event('onPlayWindowOpened', params))[0];
                expect(this.reaction.usage.isUsed()).toBe(true);
                expect(this.reaction.meetsRequirements(context)).toBe(false);
                this.player1Object.moveCard(this.palace, 'hand');
                this.game.continue();
                this.listenersAfterLeaving = this.game.listenerCount('onPlayWindowOpened:reaction');
                this.player1Object.moveCard(this.palace, 'play area');
                this.game.continue();
                this.game.raiseEvent('onPlayWindowOpened', params);
                this.game.continue();
            });

            it('should prompt for the ability', function(this: Fixture) {
                expect(this.player1).toAllowAbilityTrigger('Pearly\'s Palace');
            });

            it('resets the non-repeatable usage when its listeners are unregistered', function(this: Fixture) {
                expect(this.reaction.usage.isRepeatable()).toBe(false);
                expect(this.reaction.usage.isUsed()).toBe(false);
            });

            it('removes and restores exactly one reaction listener', function(this: Fixture) {
                expect(this.listenersAfterLeaving).toBe(this.listenerCount - 1);
                expect(this.game.listenerCount('onPlayWindowOpened:reaction')).toBe(this.listenerCount);
            });
        });
    });
});
