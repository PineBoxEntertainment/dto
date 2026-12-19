import type { IntegrationContext } from '../../helpers/integrationhelper.js';
import { requireDude } from '../../../server/game/types/cardScripts.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type DudeCard = require('../../../server/game/dudecard.js');
import AbilityDsl = require('../../../server/game/abilitydsl.js');
import GameActions = require('../../../server/game/GameActions/index.js');
import SpellAction = require('../../../server/game/spellaction.js');
import SpellCard = require('../../../server/game/spellcard.js');
import Shootout = require('../../../server/game/gamesteps/shootout.js');

interface Fixture extends IntegrationContext {
    harry: DudeCard;
    otherHarry: DudeCard;
    shaman: DudeCard;
    otherShaman: DudeCard;
    trail: DrawCard;
}

function refresh(f: Fixture) {
    f.game.raiseEvent('harryFixtureStateChanged', {});
    f.game.continue();
}

function enable(f: Fixture) {
    f.player1.moveDude(f.harry, 'townsquare');
    f.player1.moveDude(f.shaman, 'townsquare');
}

function plant(f: Fixture) {
    enable(f);
    if(f.game.currentPlayWindow?.currentPlayer === f.player2Object) {
        f.player2.clickPrompt('Pass');
    }
    f.player1.clickMenu(f.trail, 'Shoppin\' play');
    expect(f.player1).toHavePromptButton('Town Square');
    f.player1.clickPrompt('Town Square');
    expect(f.trail.parent).toBe(f.game.townsquare.locationCard);
}

describe('WoW Harry Highbinder and Town Square', function(this: Fixture) {
    integration({ numOfPlayers: 2 }, function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            const deck = this.buildDeck({ outfitTitle: 'The Sloane Gang',
                cardTitles: ['The Sloane Gang', '26023', '09022', '09033', 'Silver Pheasant\'s Bounty', 'STAMPEDE!'],
                startingTitles: ['Harry Highbinder', 'Black Elk'] });
            this.player1.selectDeck(deck); this.player2.selectDeck(deck);
            this.startGame(); this.skipToHighNoonPhase();
            this.harry = requireDude(this.player1.findCard(card => card.code === '26023' && card.location === 'play area'));
            this.otherHarry = requireDude(this.player2.findCard(card => card.code === '26023' && card.location === 'play area'));
            this.shaman = requireDude(this.player1.findCardByName('Black Elk', 'play area'));
            this.otherShaman = requireDude(this.player2.findCardByName('Black Elk', 'play area'));
            this.trail = this.player1.findCardByName('Spirit Trail');
            this.player1Object.moveCard(this.trail, 'hand');
            refresh(this);
        });

        it('starts ownerless and uncontrolled with no extra control point', function(this: Fixture) {
            const square = this.game.townsquare.locationCard;
            expect(square.controllable).toBe(false);
            expect(square.controller.equals(this.player1Object)).toBe(false);
            expect(square.control).toBe(0);
            expect(this.player1Object.getTotalControl()).toBe(0);
            expect(this.game.allCards.some(card => card.uuid === square.uuid)).toBe(false);
        });

        it('uses current influence, awards one point, returns ties to nobody, and lets the opponent control it', function(this: Fixture) {
            enable(this);
            const square = this.game.townsquare.locationCard;
            expect(square.controller).toBe(this.player1Object);
            expect(this.player1Object.getTotalControl()).toBe(1);
            expect(this.shaman.isInControlledLocation()).toBe(true);
            this.player2.moveDude(this.otherHarry, 'townsquare');
            expect(square.controllable).toBe(true);
            expect(this.game.townsquare.determineController()).toBeUndefined();
            expect(this.player1Object.getTotalControl()).toBe(0);
            this.otherHarry.modifyInfluence(1); refresh(this);
            expect(square.controller).toBe(this.player2Object);
            expect(this.player1Object.getTotalControl()).toBe(0);
            expect(this.player2Object.getTotalControl()).toBe(1);
            this.harry.deedInfluence = 100; this.harry.controlDeterminator = 'bullets'; refresh(this);
            expect(square.controller).toBe(this.player2Object);
        });

        it('requires a positive lead and ignores zero or invalid influence', function(this: Fixture) {
            enable(this);
            this.harry.influence = 0; refresh(this);
            expect(this.game.townsquare.determineController()).toBeUndefined();
            expect(this.player1Object.getTotalControl()).toBe(0);
            this.shaman.influence = Number.NaN; refresh(this);
            expect(this.game.townsquare.determineController()).toBeUndefined();
        });

        it('keeps two Harry sources independent through blanking, movement, and removal', function(this: Fixture) {
            enable(this); this.harry.booted = true; refresh(this);
            const square = this.game.townsquare.locationCard;
            expect(square.controller).toBe(this.player1Object);
            this.player2.moveDude(this.otherHarry, 'townsquare');
            this.harry.setBlank('trait'); this.game.continue();
            expect(square.control).toBe(1);
            this.player2.moveDude(this.otherHarry, this.player2Object.requireOutfit().uuid);
            expect(square.controllable).toBe(false);
            this.harry.clearBlank('trait'); this.game.continue();
            expect(square.control).toBe(1);
            this.game.resolveGameAction(GameActions.aceCard({ card: this.harry })); this.game.continue();
            expect(square.control).toBe(0);
            expect(square.controller.equals(this.player1Object)).toBe(false);
        });

        it('tracks changed dude controllers and does not add Town Square to physical card piles', function(this: Fixture) {
            enable(this);
            this.game.takeControl(this.player2Object, this.harry); this.game.continue();
            expect(this.game.townsquare.locationCard.controller).toBe(this.player2Object);
            expect(this.player2Object.getTotalControl()).toBe(1);
            expect(this.game.findLocations(card => card.isLocationCard() && !!card.controller.equals(this.player2Object)))
                .toContain(this.game.townsquare);
            expect(this.player1Object.cardsInPlay.some(card => card.uuid === 'townsquare')).toBe(false);
        });

        it('allows shopping for another dude but never goods on Harry', function(this: Fixture) {
            enable(this);
            const goods = this.player1.findCardByName('Mustang');
            expect(this.player1Object.canAttach(goods, this.harry, 'shoppin')).toBe(false);
            expect(this.player1Object.canAttach(goods, this.harry, 'ability')).toBe(false);
            expect(this.player1Object.canAttach(goods, this.harry, 'trading')).toBe(false);
            expect(this.player1Object.canAttach(goods, this.shaman, 'shoppin')).toBe(true);
            this.harry.addKeyword('Shaman 1');
            expect(this.player1Object.canAttach(new SpellCard(this.player1Object, { type_code: 'spell', keywords: 'Spirit' }), this.harry, 'shoppin')).toBe(true);
            this.harry.setBlank('trait'); this.game.continue();
            expect(this.player1Object.attach(goods, this.harry, 'ability')).toBe(true); this.game.continue();
            expect(goods.parent).toBe(this.harry);
            this.harry.clearBlank('trait'); this.game.continue();
            expect(goods.location).toBe('discard pile');
            expect(this.harry.attachments).not.toContain(goods);
        });

        it('plants a Totem through normal shopping and charges its cost', function(this: Fixture) {
            const ghostrock = this.player1Object.ghostrock;
            plant(this);
            expect(this.trail.location).toBe('play area');
            expect(this.trail.gamelocation).toBe('townsquare');
            expect(this.trail.controller).toBe(this.player1Object);
            expect(this.player1Object.ghostrock).toBe(ghostrock - Number(this.trail.cost));
            expect(this.game.townsquare.locationCard.attachments).toContain(this.trail);
            expect(this.game.attachmentValidityCheck.filterInvalidAttachments()).not.toContain(this.trail);
        });

        it('rejects planting without control, an own unbooted Shaman, or the required host type', function(this: Fixture) {
            const square = this.game.townsquare.locationCard;
            expect(this.player1Object.canAttach(this.trail, square, 'shoppin')).toBe(false);
            enable(this);
            expect(this.player1Object.canAttach(this.trail, square, 'shoppin')).toBe(true);
            this.shaman.booted = true;
            this.player2.moveDude(this.otherShaman, 'townsquare');
            expect(this.player1Object.canAttach(this.trail, square, 'shoppin')).toBe(false);
            this.shaman.booted = false;
            const deedOnly = this.player1.findCardByName('Silver Pheasant\'s Bounty');
            expect(this.player1Object.canAttach(deedOnly, square, 'shoppin')).toBe(false);
            expect(this.player1Object.canAttach(this.player1.findCardByName('Mustang'), square, 'shoppin')).toBe(false);
            this.trail.attachmentRestriction({ type: 'outfit' });
            expect(this.player1Object.canAttach(this.trail, square, 'shoppin')).toBe(false);
        });

        it('applies and removes Spirit Trail adjacency from Town Square to an out-of-town location', function(this: Fixture) {
            plant(this);
            const ranch = this.player2.findCardByName('Blake Ranch');
            this.game.resolveGameAction(GameActions.putIntoPlay({
                card: ranch, player: this.player2Object, params: {playingType: 'ability', force: true}
            }));
            this.game.continue();
            expect(ranch.location).toBe('play area');
            expect(this.game.townsquare.isAdjacent(ranch.uuid)).toBe(false);

            this.game.resolveGameAction(GameActions.moveDude({card: this.otherShaman, targetUuid: ranch.uuid}));
            this.game.continue();
            expect(this.otherShaman.gamelocation).toBe(ranch.uuid);
            expect(this.otherShaman.booted).toBe(false);
            const otherTrail = this.player2.findCardByName('Spirit Trail');
            expect(this.player2Object.attach(otherTrail, ranch, 'ability')).toBe(true);
            this.game.continue();
            expect(this.game.townsquare.isAdjacent(ranch.uuid)).toBe(true);
            expect(ranch.isAdjacent('townsquare')).toBe(true);
            this.game.resolveGameAction(GameActions.discardCard({ card: otherTrail })); this.game.continue();
            expect(this.game.townsquare.isAdjacent(ranch.uuid)).toBe(false);
            expect(ranch.isAdjacent('townsquare')).toBe(false);
        });

        it('keeps Totems planted and castable after control changes or disappears', function(this: Fixture) {
            plant(this);
            this.player2.moveDude(this.otherHarry, 'townsquare');
            this.player2.moveDude(this.otherShaman, 'townsquare');
            this.otherHarry.modifyInfluence(1); refresh(this);
            expect(this.game.townsquare.locationCard.controller).toBe(this.player2Object);
            expect(this.trail.controller).toBe(this.player1Object);
            expect(this.player2Object.isAllowed(this.trail, 'controller')).toBe(true);
            const ability = this.trail.abilities.actions[0];
            if(!(ability instanceof SpellAction)) {
                throw new Error('Expected a spell action');
            }
            expect(ability.spell.canBeCasted(this.player1Object)).toBe(this.shaman);
            expect(ability.spell.canBeCasted(this.player2Object)).toBe(this.otherShaman);
            this.harry.setBlank('trait'); this.otherHarry.setBlank('trait'); this.game.continue();
            expect(this.game.townsquare.locationCard.control).toBe(0);
            expect(this.trail.location).toBe('play area');
            expect(this.trail.parent).toBe(this.game.townsquare.locationCard);
            expect(ability.spell.canBeCasted(this.player2Object)).toBe(this.otherShaman);
            expect(this.game.attachmentValidityCheck.filterInvalidAttachments()).not.toContain(this.trail);
        });

        it('lets the opponent cast a planted Totem through its real card menu after control disappears', function(this: Fixture) {
            plant(this); this.player2.moveDude(this.otherShaman, 'townsquare');
            this.harry.setBlank('trait'); this.game.continue();
            this.player2Object.drawDeck[0].value = 13;
            this.player2.clickMenu(this.trail, 'Use ability');
            this.player2.clickCard(this.otherShaman);
            this.player2.clickCard(this.player2Object.requireOutfit());
            expect(this.otherShaman.gamelocation).toBe(this.player2Object.requireOutfit().uuid);
            expect(this.trail.booted).toBe(true);
            expect(this.trail.parent).toBe(this.game.townsquare.locationCard);
        });

        it('uses the Town Square point in check and victory totals and removes it when disabled', function(this: Fixture) {
            enable(this); this.otherHarry.influence = 0; refresh(this);
            expect(this.player2Object.isInCheck()).toBe(true);
            expect(this.game.simulateSundown().getPlayers().find(player => player.name === this.player2Object.name)?.isInCheck()).toBe(true);
            this.harry.setBlank('trait'); this.game.continue();
            expect(this.player2Object.isInCheck()).toBe(false);
        });

        for(const controlled of [false, true]) {
            it(`allows the opponent to defend a job marking ${controlled ? 'controlled' : 'uncontrolled'} Town Square`, function(this: Fixture) {
                enable(this); this.player2.moveDude(this.otherHarry, 'townsquare');
                if(controlled) {
                    this.otherHarry.modifyInfluence(1); refresh(this);
                }
                const stampede = this.player1.findCardByName('STAMPEDE!');
                this.player1Object.moveCard(stampede, 'hand');
                if(this.game.currentPlayWindow?.currentPlayer === this.player2Object) {
                    this.player2.clickPrompt('Pass');
                }
                this.player1.clickMenu(stampede, 'Use ability');
                this.player1.clickCard(this.harry);
                this.player1.clickPrompt('Done');
                expect(this.player2).toHavePrompt('Do you want to oppose?');
                this.player2.clickPrompt('Yes');
                this.player2.clickCard(this.otherHarry);
                this.player2.clickPrompt('Done');
                expect(this.game.shootout?.opposingPlayerName).toBe(this.player2Object.name);
                expect(this.otherHarry.bounty).toBe(0);
            });
        }

        it('serializes public control and Totems identically for players and spectators, including reconnects', function(this: Fixture) {
            plant(this);
            const states = [this.player1Object.name, this.player2Object.name, 'Viewer'].map(name =>
                JSON.parse(JSON.stringify(this.game.getState(name))));
            const publicControl = states.map(state => ({ controller: state.townsquare.controller,
                controllable: state.townsquare.controllable, control: state.townsquare.control }));
            expect(publicControl[0]).toEqual(publicControl[1]);
            expect(publicControl[0]).toEqual(publicControl[2]);
            expect(states.map(state => state.townsquare.attachments[0].uuid)).toEqual([this.trail.uuid, this.trail.uuid, this.trail.uuid]);
            expect(states[0].townsquare.controller).toEqual({ id: this.player1Object.id, name: this.player1Object.name });
            expect(states[0].townsquare.attachments[0].uuid).toBe(this.trail.uuid);
            expect(this.game.getState(this.player1Object.name)).toEqual(this.game.getState(this.player1Object.name));
            this.game.resolveGameAction(GameActions.discardCard({ card: this.trail })); this.game.continue();
            expect(this.game.townsquare.locationCard.attachments.length).toBe(0);
            expect(this.trail.parent).toBeUndefined();
        });

        it('isolates cloned control and includes the point in Sundown simulation', function(this: Fixture) {
            enable(this);
            const clone = this.game.clone();
            const clonedHarry = requireDude(clone.findCardInPlayByUuid(this.harry.uuid));
            clonedHarry.gamelocation = this.player1Object.requireOutfit().uuid;
            clone.effectEngine.reapplyStateDependentEffects();
            expect(clone.townsquare.locationCard.control).toBe(0);
            expect(this.game.townsquare.locationCard.control).toBe(1);
            expect(this.game.simulateSundown().getPlayers().find(player => player.name === this.player1Object.name)?.getTotalControl()).toBe(1);
        });

        it('leaves Town Square Public for callouts and jobs, without trespassing bounty', function(this: Fixture) {
            enable(this); this.player2.moveDude(this.otherHarry, 'townsquare');
            const fight = new Shootout(this.game, 'high noon', this.harry, this.otherHarry, { isSimulation: true });
            this.game.shootout = fight;
            expect(this.game.townsquare.isDeed()).toBe(false);
            expect(this.game.townsquare.locationCard.isPublic()).toBe(true);
            expect(fight.isBreakinAndEnterin(this.otherHarry)).toBe(false);
            expect(this.game.townsquare.locationCard.controller.equals(this.player1Object)).toBe(false);
        });

        it('only applies explicitly attached effects to Town Square', function(this: Fixture) {
            enable(this);
            this.harry.persistentEffect({ match: () => true, targetController: 'any', effect: AbilityDsl.effects.modifyControl(1) });
            this.game.continue();
            expect(this.game.townsquare.locationCard.control).toBe(1);
        });
    });
});
