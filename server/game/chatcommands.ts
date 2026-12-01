import type Game = require('./game.js');
import type Player = require('./player.js');
import DrawCard = require('./drawcard.js');
import DudeCard = require('./dudecard.js');
import type TownsquareCard = require('./townsquarecard.js');
import type {NumericStat} from './types/physicalCards.js';
type ChatArgs = [(string | null | undefined)?, ...(string | undefined)[]];
type Target = DrawCard | TownsquareCard;
type CommandName = '/ace' | '/add-keyword' | '/add-card' | '/attach' | '/bullets' | '/blank' | '/bounty' | '/cancel-prompt' | '/cancel-shootout' | '/clear-shooter' | '/clear-suit' | '/clear-effects' | '/control' | '/done' | '/discard-random' | '/discard-random-solo' | '/discard-deck' | '/discard-deck-solo' | '/disconnectme' | '/draw' | '/draw-solo' | '/give-control' | '/hand-rank' | '/hand-rank-solo' | '/inf' | '/join-posse' | '/join-without-move' | '/kung-fu' | '/look-deck' | '/look-deck-solo' | '/move' | '/pass' | '/prod' | '/pull' | '/rematch' | '/remove-from-game' | '/remove-from-posse' | '/remove-keyword' | '/reset-abilities' | '/reset-stats' | '/reveal-hand' | '/reveal-hand-solo' | '/reveal-deck' | '/reveal-deck-solo' | '/shooter' | '/shuffle-discard' | '/shuffle-discard-solo' | '/skill-rating' | '/suit' | '/token' | '/use' | '/unblank' | '/value';
type CommandHandler = (player: Player, args: ChatArgs) => boolean | void;
interface Modifier {mod?: number; set?: number; text: string | null | undefined}
import TextHelper = require('./TextHelper');
import Deck = require('./Deck');
import RematchPrompt = require('./gamesteps/RematchPrompt');
import Constants = require('./Constants/index.js');
const {Tokens} = Constants;
import PlayingTypes = require('./Constants/PlayingTypes');

class ChatCommands {
    game: Game;
    commands: Record<CommandName, CommandHandler>;
    declare pullingDude?: DudeCard;
    declare pullDifficulty?: number;
    constructor(game: Game) {
        this.game = game;
        this.commands = {
            '/ace': this.ace,
            '/add-keyword': this.addKeyword,
            '/add-card': this.addCard,
            '/attach': this.attach,
            '/bullets': this.bullets,
            '/blank': this.blank,
            '/bounty': this.bounty,
            '/cancel-prompt': this.cancelPrompt,
            '/cancel-shootout': this.cancelShootout,
            '/clear-shooter': this.clearShooter,
            '/clear-suit': this.clearSuit,
            '/clear-effects': this.clearEffects,
            '/control': this.control,
            '/done': this.done,
            '/discard-random': this.discardRandom,
            '/discard-random-solo': this.discardRandomSolo,
            '/discard-deck': this.discardFromDeck,
            '/discard-deck-solo': this.discardFromDeckSolo,
            '/disconnectme': this.disconnectMe,
            '/draw': this.draw,
            '/draw-solo': this.drawSolo,
            '/give-control': this.giveControl,
            '/hand-rank': this.handRank,
            '/hand-rank-solo': this.handRankSolo,
            '/inf': this.influence,
            '/join-posse': this.joinPosse,
            '/join-without-move': this.joinPosseWoMove,
            '/kung-fu': this.kungFuRating,
            '/look-deck': this.lookAtDeck,
            '/look-deck-solo': this.lookAtDeckSolo,
            '/move': this.move,
            '/pass': this.pass,
            '/prod': this.prod,
            '/pull': this.pull,
            '/rematch': this.rematch,
            '/remove-from-game': this.removeFromGame,
            '/remove-from-posse': this.removeFromPosse,
            '/remove-keyword': this.removeKeyword,
            '/reset-abilities': this.resetAbilities,
            '/reset-stats': this.resetStats,
            '/reveal-hand': this.revealHand,
            '/reveal-hand-solo': this.revealHandSolo,
            '/reveal-deck': this.revealDeck,
            '/reveal-deck-solo': this.revealDeckSolo,
            '/shooter': this.shooter,
            '/shuffle-discard': this.shuffleDiscard,
            '/shuffle-discard-solo': this.shuffleDiscardSolo,
            '/skill-rating': this.skillRating,
            '/suit': this.suit,
            '/token': this.setToken,
            '/use': this.useAbility,
            '/unblank': this.unblank,
            '/value': this.value
        };
    }

    executeCommand(player: Player | null | undefined, command: string, args: ChatArgs) {
        if(!player || !this.hasCommand(command)) {
            return false;
        }

        const result = this.commands[command].call(this, player, args);
        this.game.raiseEvent('onChatCommandCall', { command });
        return result !== false;
    }

    draw(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);

        this.game.addAlert('danger', '{0} uses the /draw command to draw {1} cards to {2}\'s hand', player, num);

        player.drawCardsToHand(num);
    }

    drawSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.draw(this.requireAutomaton(), args);
    }

    bullets(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set bullets for',
            waitingPromptTitle: 'Waiting for opponent to set bullets',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'goods'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'modify bullets (' + modifier.text + ')', () => {
                    const bullets = modifierDelta(modifier, card.bullets);
                    card.bullets = Number(card.bullets) + bullets;
                    this.game.addAlert('danger', '{0} uses the /bullets command to set the bullets of {1} to {2}', p, card, card.bullets);
                });
                return true;
            }
        });
    }

    bounty(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set bounty for',
            waitingPromptTitle: 'Waiting for opponent to set bounty',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.handleAction(p, card, 'modify bounty (' + modifier.text + ')', () => {
                    const change = modifierDelta(modifier, card.bounty);
                    if(change < 0) {
                        card.decreaseBounty(change * -1);
                    } else {
                        card.increaseBounty(change);
                    }

                    this.game.addAlert('danger', '{0} uses the /bounty command to set the bounty of {1} to {2}', p, card, card.bounty);
                });
                return true;
            }
        });
    }

    influence(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        const type = args[2] || 'influence';
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set ' + type + ' for',
            waitingPromptTitle: 'Waiting for opponent to set ' + type,
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'goods'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'modify influence (' + modifier.text + ')', () => {
                    // TODO M2 so far we only use standard influence, no influence:deed
                    const influence = modifierDelta(modifier, card.influence);
                    card.influence = Number(card.influence) + influence;
                    this.game.addAlert('danger', '{0} uses the /influence command to set the influence of {1} to {2}', p, card, card.influence);
                });
                return true;
            }
        });
    }

    control(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set control for',
            waitingPromptTitle: 'Waiting for opponent to set control',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'deed', 'goods', 'spell', 'outfit'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'modify control points (' + modifier.text + ')', () => {
                    const control = modifierDelta(modifier, card.control);
                    card.control = Number(card.control) + control;
                    this.game.addAlert('danger', '{0} uses the /control command to set the control of {1} to {2}', p, card, card.control);
                });
                return true;
            }
        });
    }

    handRank(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);
        const totalRank = Number(player.getHandRank()?.rank) + player.rankModifier;
        const change = num - totalRank;
        player.modifyRank(change);
        this.game.addAlert('danger', '{0} uses the /hand-rank command to set their hand rank to {1}',
            player, player.getTotalRank());
    }

    handRankSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.handRank(this.requireAutomaton(), args);
    }

    pass(player: Player) {
        if(this.game.currentPlayWindow && this.game.currentPlayWindow.name !== 'gambling') {
            runWindowCommand(this.game.currentPlayWindow, 'onPass', player);
        }
    }

    done(player: Player) {
        if(this.game.currentPlayWindow && this.game.currentPlayWindow.name !== 'gambling') {
            runWindowCommand(this.game.currentPlayWindow, 'onDone', player);
        }
    }

    pull(player: Player, args: ChatArgs) {
        const condition = args[1] === 'kf' ? (card: DudeCard) => card.isKungFu() : (card: DudeCard) => card.isSkilled();
        const num = this.getNumberOrDefault(args[1], 0);
        if(!num && args[1] !== 'kf') {
            const card = player.pull(() => true, true);
            if(card) {
                player.handlePulledCard(card);
            }
            return;
        }
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude performing pull',
            waitingPromptTitle: 'Waiting for opponent to select dude performing pull',
            cardCondition: (card: Target) => card.location === 'play area' &&
                card.controller === player &&
                card instanceof DudeCard && condition(card),
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.pullingDude = card;
                this.pullDifficulty = num;
                if(player.unscriptedCardPlayed) {
                    player.unscriptedPull = {
                        pullingDude: card
                    };
                }
                const skillsOrFu = args[1] !== 'kf' ? card.getSkills() : ['kung fu'];
                if(skillsOrFu.length > 1) {
                    const buttons = skillsOrFu.map(skill => {
                        return { text: skill.charAt(0).toUpperCase() + skill.slice(1), arg: skill, method: 'selectSkillOrFu' };
                    });
                    this.game.promptWithMenu(p, this, {
                        activePrompt: {
                            menuTitle: 'Select skill',
                            buttons: buttons
                        },
                        source: {title: 'Chat command'}
                    });
                } else {
                    this.selectSkillOrFu(p, skillsOrFu[0]);
                }
                return true;
            }
        });
    }

    prod(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set production for',
            waitingPromptTitle: 'Waiting for opponent to set production',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'goods', 'deed', 'outfit'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'modify production (' + modifier.text + ')', () => {
                    const prod = modifierDelta(modifier, card.production);
                    card.production = Number(card.production) + prod;
                    this.game.addAlert('danger', '{0} uses the /prod command to set the production of {1} to {2}',
                        p, card, card.production);
                });
                return true;
            }
        });
    }

    resetAbilities(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to reset ability for',
            waitingPromptTitle: 'Waiting for opponent to reset ability',
            cardCondition: (card: Target) => card.location === 'play area' && card.controller === player,
            cardType: ['dude', 'deed', 'goods', 'spell', 'action', 'outfit', 'legend'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                card.resetAbilities();
                this.game.addAlert('danger', '{0} uses the /reset-ability command to reset abilities for card {1}', p, card);
                return true;
            }
        });
    }

    skillRating(player: Player, args: ChatArgs) {
        const skillArg = args[1];
        if(!skillArg) {
            return;
        }
        const skillName = skillArg === 'mad' ? 'mad scientist' : skillArg;
        const modifier = this.determineModifier(args[2]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to modify skill/kung fu rating for',
            waitingPromptTitle: 'Waiting for opponent to select card',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, `modify ${skillName} rating (${modifier.text})`, () => {
                    const currentRating = card.keywords.getSkillRating(skillName);
                    if(currentRating === null || currentRating === undefined) {
                        this.game.addAlert('danger', '{0} uses the /skill-rating or /kung-fu, but {1} is missing {2}. First add it using /add-keyword',
                            p, card, skillName);
                        return true;
                    }
                    const change = modifierDelta(modifier, currentRating);
                    card.keywords.modifySkillRating(skillName, change);
                    if(skillName !== 'kung fu') {
                        this.game.addAlert('danger', '{0} uses the /skill-rating command to set {1} rating of {2} to {3}',
                            p, skillName, card, card.keywords.getSkillRating(skillName));
                    } else {
                        this.game.addAlert('danger', '{0} uses the /kung-fu command to set {1} rating of {2} to {3}',
                            p, skillName, card, card.keywords.getSkillRating(skillName));
                    }
                });
                return true;
            }
        });
    }

    kungFuRating(player: Player, args: ChatArgs) {
        this.skillRating(player, [null, 'kung fu', args[1]]);
    }

    shooter(player: Player, args: ChatArgs) {
        let type = args[1];
        if(!type || type === 'stud') {
            type = 'Stud';
        }
        if(type === 'draw') {
            type = 'Draw';
        }
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude to set shooter type for',
            waitingPromptTitle: 'Waiting for opponent to set shooter type',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.handleAction(p, card, `set as ${type}`, () => {
                    card.addStudEffect('chatcommand', type);
                    this.game.addAlert('danger', '{0} uses the /shooter command to set the {1} to {2}', p, card, type);
                });
                return true;
            }
        });
    }

    clearShooter(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude to clear chatcommand shooter type for',
            waitingPromptTitle: 'Waiting for opponent to clear shooter type',
            cardCondition: (card: Target) => card.location === 'play area' && card.controller === player,
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                card.removeStudEffect('chatcommand');
                this.game.addAlert('danger', '{0} uses the /clear-shooter command to clear chatcommand shooter type for {1}', p, card);
                return true;
            }
        });
    }

    suit(player: Player, args: ChatArgs) {
        const type = args[1];
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set suit for',
            waitingPromptTitle: 'Waiting for opponent to set suit',
            cardCondition: (card: Target) => (card.location !== undefined && ['play area', 'draw hand'].includes(card.location)),
            cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, `modify suit (${type})`, () => {
                    card.addSuitEffect('chatcommand', type);
                    this.game.addAlert('danger', '{0} uses the /suit command to set the {1} to {2}', p, card, type);
                });
                return true;
            }
        });
    }

    clearSuit(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to clear chatcommand suit for',
            waitingPromptTitle: 'Waiting for opponent to clear suit',
            cardCondition: (card: Target) => card.location === 'play area' && card.controller === player,
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                card.removeSuitEffect('chatcommand');
                this.game.addAlert('danger', '{0} uses the /clear-suit command to clear chatcommand suit for {1}', p, card);
                return true;
            }
        });
    }

    ace(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to ace card',
            cardCondition: (card: Target) => (card.location !== undefined && ['hand', 'draw hand', 'discard pile', 'play area'].includes(card.location)),
            cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'ace', () => {
                    card.controller.aceCard(card);
                    this.game.addAlert('danger', '{0} uses the /ace command to ace {1}', p, card);
                });
                return true;
            }
        });
    }

    joinPosse(player: Player, doMove: unknown = true) {
        if(!this.game.shootout) {
            return;
        }
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude to join posse',
            waitingPromptTitle: 'Waiting for opponent to select dude to join posse',
            cardCondition: (card: Target) => card.location === 'play area' && !card.isParticipating(),
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.handleAction(p, card, 'join to posse', () => {
                    this.requireShootout().addToPosse(card);
                    let actionText = 'add';
                    if(doMove) {
                        card.moveToShootoutLocation({ needToBoot: false, allowBooted: true });
                        actionText = 'move';
                    }
                    this.game.addAlert('danger', '{0} uses the /join-posse command to {1} {2} to posse', p, actionText, card);
                });
                return true;
            }
        });
    }

    joinPosseWoMove(player: Player) {
        this.joinPosse(player, false);
    }

    move(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude to move',
            waitingPromptTitle: 'Waiting for opponent to select dude to move',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.game.promptForLocation(p, {
                    activePromptTitle: 'Select where to move ' + card.title,
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                        if(!selected || Array.isArray(selected)) {
                            return false;
                        }
                        const location = selected;
                        this.handleAction(p, card, `move to ${location.title}`, () => {
                            player.moveDude(card, location.uuid, {
                                isCardEffect: false,
                                needToBoot: false,
                                allowBooted: true
                            });
                            this.game.addAlert('danger', '{0} uses the /move command to move {1} to {2}', p, card, location);
                        });
                        return true;
                    }
                });
                return true;
            }
        });
    }

    removeFromPosse(player: Player) {
        if(!this.game.shootout) {
            return;
        }
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude to remove from posse',
            waitingPromptTitle: 'Waiting for opponent to select dude to remove from posse',
            cardCondition: (card: Target) => card.location === 'play area' && card.isParticipating(),
            cardType: ['dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireDude(requireCard(selected));
                this.handleAction(p, card, 'remove from posse', () => {
                    this.requireShootout().removeFromPosse(card);
                    this.game.addAlert('danger', '{0} uses the /remove-from-posse command to remove {1} from posse', p, card);
                });
                return true;
            }
        });
    }

    blank(player: Player, args: ChatArgs) {
        const blankType = args[1] || 'full';
        const blankBonuses = ['bulletBonuses', 'infBonuses'].includes(blankType);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to blank card',
            cardCondition: (card: Target) => card.location === 'play area' &&
                (!blankBonuses || card.getType() === 'goods'),
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'blank', () => {
                    card.setBlank(blankType);
                    this.game.addAlert('danger', '{0} uses the /blank command to blank {1} (type "{2}")', p, card, blankType);
                });
                return true;
            }
        });
    }

    unblank(player: Player, args: ChatArgs) {
        const blankType = args[1] || 'full';
        const blankBonuses = ['bulletBonuses', 'infBonuses'].includes(blankType);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to unblank card',
            cardCondition: (card: Target) => card.location === 'play area' &&
                (!blankBonuses || card.getType() === 'goods'),
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'unblank', () => {
                    card.clearBlank(blankType);
                    this.game.addAlert('danger', '{0} uses the /unblank command to remove the blank condition from {1} (type "{2}")', p, card, blankType);
                });
                return true;
            }
        });
    }

    addKeyword(player: Player, args: ChatArgs) {
        const keyword = args[1];
        if(!keyword) {
            return false;
        }

        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to add keyword to card',
            cardCondition: (card: Target) => card.location === 'play area',
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'add keyword to', () => {
                    card.addKeyword(keyword);
                    this.game.addAlert('danger', '{0} uses the /add-keyword command to add the {1} keyword to {2}', p, keyword, card);
                });
                return true;
            }
        });
    }

    removeKeyword(player: Player, args: ChatArgs) {
        const keyword = args[1];
        if(!keyword) {
            return false;
        }

        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to add keyword to card',
            cardCondition: (card: Target) => card.location === 'play area',
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'remove keyword from', () => {
                    card.removeKeyword(keyword);
                    this.game.addAlert('danger', '{0} uses the /remove-keyword command to remove the {1} keyword from {2}', p, keyword, card);
                });
                return true;
            }
        });
    }

    discardFromDeck(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);

        this.game.addAlert('danger', '{0} uses the /discard-deck command to discard {1} from deck', player, TextHelper.count(num, 'card'));

        player.discardFromDrawDeck(num);
    }

    discardFromDeckSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.discardFromDeck(this.requireAutomaton(), args);
    }

    discardRandom(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);

        this.game.addAlert('danger', '{0} uses the /discard-random command to discard {1} at random', player, TextHelper.count(num, 'card'));

        player.discardAtRandom(num);
    }

    discardRandomSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.discardRandom(this.requireAutomaton(), args);
    }

    giveControl(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a dude',
            waitingPromptTitle: 'Waiting for opponent to give control',
            cardCondition: (card: Target) => (card.location !== undefined && ['play area', 'discard pile', 'dead pile'].includes(card.location)) && card.controller === player,
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.game.promptForOpponentChoice(player, {
                    onSelect: (otherPlayer: Player) => {
                        this.game.takeControl(otherPlayer, card);
                        this.game.addAlert('danger', '{0} uses the /give-control command to pass control of {1} to {2}', p, card, otherPlayer);
                    }
                });

                return true;
            }
        });
    }

    cancelPrompt(player: Player) {
        this.game.addAlert('danger', '{0} uses the /cancel-prompt to skip the current step.', player);
        this.game.pipeline.cancelStep();
        this.game.cancelPromptUsed = true;
    }

    cancelShootout(player: Player) {
        if(!this.game.shootout) {
            return;
        }
        this.game.addAlert('danger', '{0} uses the /cancel-shootout to end the shootout.', player);
        if(this.game.shootout.leaderPosse) {
            this.game.shootout.actOnLeaderPosse(dude => this.requireShootout().removeFromPosse(dude));
        }
    }

    setToken(player: Player, args: ChatArgs) {
        const token = args[1];
        const num = this.getNumberOrDefault(args[2], 1);

        if(!this.isValidToken(token)) {
            return false;
        }

        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to set token',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'deed', 'goods', 'spell', 'outfit'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, `set token ${token} (${num})`, () => {
                    const numTokens = card.tokens[token] || 0;
                    card.modifyToken(token, num - numTokens);
                    this.game.addAlert('danger', '{0} uses the /token command to set the {1} token count of {2} to {3}', p, token, card, num);
                });
                return true;
            }
        });
    }

    disconnectMe(player: Player) {
        const socket = player.socket;
        if(!socket) {
            throw new TypeError('Disconnecting requires a player socket');
        }
        socket.disconnect();
    }

    revealHand(player: Player) {
        this.game.addAlert('danger',
            '{0} uses the /reveal-hand command to reveal their hand as: {1}', player, player.hand);
    }

    revealHandSolo(player: Player) {
        if(!this.game.isSolo()) {
            return;
        }
        this.game.addAlert('danger',
            '{0} uses the /reveal-hand command to reveal Automaton hand as: {1}', player, this.requireAutomaton().hand);
    }

    revealDeck(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);
        const topCards = player.drawDeck.slice(0, num);
        this.game.addAlert('danger',
            '{0} uses the /reveal-deck command to reveal {1} cards from deck: {2}', player, num, topCards);
    }

    revealDeckSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.revealDeck(this.requireAutomaton(), args);
    }

    lookAtDeck(player: Player, args: ChatArgs) {
        const num = this.getNumberOrDefault(args[1], 1);
        const actualAmount = Math.min(num, player.drawDeck.length);
        const topCards = player.drawDeck.slice(0, actualAmount);
        this.game.promptForSelect(player, {
            activePromptTitle: `Look at ${player.name}'s deck`,
            revealTargets: true,
            cardCondition: (card: Target) => card.location === 'draw deck' &&
                card.controller === player &&
                topCards.some(topCard => topCard === card),
            onSelect: () => true
        });
        this.game.addAlert('danger',
            '{0} uses the /look-deck command to look at {1} cards from top of their deck', player, num);
    }

    lookAtDeckSolo(player: Player, args: ChatArgs) {
        if(!this.game.isSolo()) {
            return;
        }
        this.lookAtDeck(this.requireAutomaton(), args);
    }

    removeFromGame(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to remove a card from the game',
            cardCondition: (card: Target) => card.controller === player && card.owner === player && !(card.location !== undefined && ['out of game'].includes(card.location)),
            cardType: ['dude', 'deed', 'goods', 'spell', 'action', 'joker'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                player.removeCardFromGame(card);
                this.game.addAlert('danger', '{0} uses the /remove-from-game command to remove {1} from the game', player, card);
                return true;
            }
        });
    }

    value(player: Player, args: ChatArgs) {
        const modifier = this.determineModifier(args[1]);
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to set value for',
            waitingPromptTitle: 'Waiting for opponent to set value',
            cardCondition: (card: Target) => card.location === 'play area',
            cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.handleAction(p, card, 'modify value (' + modifier.text + ')', () => {
                    const value = modifierDelta(modifier, card.value);
                    card.value = Number(card.value) + value;
                    this.game.addAlert('danger', '{0} uses the /value command to set the value of {1} to {2}', p, card, card.value);
                });
                return true;
            }
        });
    }

    clearEffects(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card',
            waitingPromptTitle: 'Waiting for opponent to select a card',
            cardCondition: (card: Target) => card.location === 'play area' && card.controller === player && card.owner === player,
            cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                this.game.effectEngine.effects.forEach(effect => {
                    if(effect.source !== card) {
                        effect.removeTarget(card);
                    }
                });
                this.game.addAlert('danger', '{0} uses the /clear-effects command to remove effects from {1}', player, card);
                return true;
            }
        });
    }

    addCard(player: Player, args: ChatArgs) {
        const cardInfo = args.slice(1).join(' ');
        const card = Object.values(this.game.cardData).find(c => {
            return c.title.toLowerCase() === cardInfo.toLowerCase() || c.code === cardInfo;
        });

        if(!card) {
            return false;
        }
        if(this.game.restrictedList?.isPt && !player.user.permissions?.isContributor) {
            return false;
        }

        const deck = new Deck({});
        const preparedCard = deck.createCard(player, card);

        if(!preparedCard) {
            return true;
        }

        preparedCard.applyAnyLocationPersistentEffects();

        if(preparedCard.isToken()) {
            player.putIntoPlay(preparedCard, {targetLocationUuid: requireOutfit(player).uuid});
        } else {
            if(deck.isDrawCard(card)) {
                player.moveCard(preparedCard, 'draw deck');
            }
        }

        this.game.allCards.push(preparedCard);
        if(!player.allCards) {
            throw new TypeError('Adding a card requires a prepared player deck');
        }
        player.allCards.push(preparedCard);

        if(preparedCard.isToken()) {
            this.game.addAlert('danger', '{0} uses the /add-card command to put Token {1} into their outfit', player, preparedCard);
        } else {
            this.game.addAlert('danger', '{0} uses the /add-card command to add {1} to their deck', player, preparedCard);
        }

        return true;
    }

    attach(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to attach/reattach',
            waitingPromptTitle: 'Waiting for opponent to select card to attach/reattach',
            cardCondition: (card: Target) => (card.location !== undefined && ['play area', 'hand', 'discard pile', 'being played'].includes(card.location)) &&
                (card.controller === player || card.controller === this.game.automaton),
            cardType: ['goods', 'spell', 'action', 'dude'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const cardToAttach = requireCard(selected);
                const title = (cardToAttach.parent ? 'reattach ' : 'attach ') + cardToAttach.title;
                this.game.promptForSelect(p, {
                    activePromptTitle: 'Select where to ' + title,
                    waitingPromptTitle: 'Waiting for opponent to select parent for attachment',
                    cardCondition: (card: Target) => card.location === 'play area' &&
                        ('canAttach' in card.controller && 'attachments' in card && card.controller.canAttach(cardToAttach, card, PlayingTypes.Chatcommand)) &&
                        (card.controller === player ||
                        cardToAttach.hasKeyword('condition') ||
                        cardToAttach.hasKeyword('totem') ||
                        card.controller === this.game.automaton),
                    cardType: ['deed', 'dude', 'outfit'],
                    onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                        const target = requireCard(selected);
                        player.performAttach(cardToAttach, target, PlayingTypes.Chatcommand);
                        this.game.addAlert('danger', '{0} uses the /attach command to attach {1} to {2}', player, cardToAttach, target);
                        this.game.attachmentValidityCheck.enforceValidity();
                        return true;
                    }
                });
                return true;
            }
        });
    }

    useAbility(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select a card to use',
            waitingPromptTitle: 'Waiting for opponent to select card to use',
            cardCondition: (card: Target) => (card.location !== undefined && ['play area', 'hand'].includes(card.location)) && card.controller === player,
            cardType: ['goods', 'spell', 'action', 'dude', 'deed', 'outfit', 'legend'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                const unscriptedText = card.isScripted() ? '' : ' unscripted';
                if(card.getType() === 'action' && card.location === 'hand') {
                    this.game.addAlert('warning', '{0} is playing{1} {2}', p, unscriptedText, card);
                    p.moveCard(card, 'being played');
                } else {
                    this.game.addAlert('warning', '{0} uses{1} card {2}', p, unscriptedText, card);
                }
                if(this.game.currentPlayWindow) {
                    player.unscriptedCardPlayed = card;
                }
                return true;
            }
        });
    }

    resetStats(player: Player, args: ChatArgs) {
        const stat = args[1];
        let statsToReset: ResetStat[] = ['suit', 'value', 'bullets', 'influence', 'control', 'upkeep', 'production'];
        if(stat && !isResetStat(stat)) {
            this.game.addAlert('danger', '{0} uses the /reset-stats command with incorrect stat "{1}"',
                player, stat);
            return;
        }
        let textStat = 'stats';
        if(stat) {
            textStat = stat;
            if(!isResetStat(stat)) {
                throw new TypeError('A reset requires a supported stat');
            }
            statsToReset = [stat];
        }
        this.game.promptForSelect(player, {
            activePromptTitle: `Select a card to reset stat${textStat}`,
            waitingPromptTitle: 'Waiting for opponent to reset stats',
            cardCondition: (card: Target) => card.location === 'play area' && card.controller === player,
            cardType: ['goods', 'spell', 'action', 'dude', 'deed'],
            onSelect: (p: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                statsToReset.forEach(stat => {
                    if(stat === 'suit') {
                        const suit = card.getPrintedStat(stat);
                        if(suit !== undefined && typeof suit !== 'string') {
                            throw new TypeError('Resetting a suit requires its printed suit');
                        }
                        card.addSuitEffect('chatcommand', suit);
                    } else {
                        if(stat) {
                            // Preserve raw nullable printed values through the existing setters.
                            Reflect.set(card, stat, card.getPrintedStat(stat));
                        }
                    }
                });
                this.game.addAlert('danger', '{0} uses the /reset-stats command to set{1} of {2} to printed',
                    p, textStat, card);
                return true;
            }
        });
    }

    shuffleDiscard(player: Player) {
        player.shuffleDiscardToDrawDeck();
    }

    shuffleDiscardSolo() {
        if(!this.game.isSolo()) {
            return;
        }
        this.requireAutomaton().shuffleDiscardToDrawDeck();
    }

    getNumberOrDefault(string: string | null | undefined, defaultNumber: number, allowNeg = false) {
        let num = parseInt(String(string));

        if(isNaN(num)) {
            num = defaultNumber;
        }

        if(num < 0 && !allowNeg) {
            num = defaultNumber;
        }

        return num;
    }

    isValidToken(token: string | undefined): token is typeof Tokens['bounty' | 'ghostrock'] {
        if(!token) {
            return false;
        }

        return Tokens.includes(token);
    }

    rematch(player: Player) {
        if(this.game.finishedAt) {
            this.game.addAlert('info', '{0} is requesting a rematch', player);
        } else {
            this.game.addAlert('danger', '{0} is requesting a rematch.  The current game is not finished', player);
        }

        this.game.queueStep(new RematchPrompt(this.game, player));
    }

    handleAction(player: Player, card: DrawCard, action: string, handler: () => unknown) {
        if(card.controller === player || card.controller === this.game.automaton) {
            handler();
        } else {
            this.game.promptForYesNo(card.controller, {
                promptTitle: 'Chat Command',
                title: `${player.name} wants to ${action} for ${card.title}, do you allow them to continue?`,
                onYes: () => {
                    handler();
                },
                onNo: () => {
                    this.game.addAlert('danger', '{0} does not allow chatcommand action "{1}" run by {2}',
                        card.controller, action, player);
                }
            });
        }
    }

    selectSkillOrFu(player: Player, skillOrFu: string | undefined) {
        const pullBonus = this.requirePullingDude().getSkillRating(skillOrFu || '');
        this.game.addAlert('warning', '{0} uses the /pull command to perform "{1}" pull with {2}',
            player, skillOrFu, this.pullingDude);
        player.handlePull({
            successCondition: (pulledValue: number) => {
                if(skillOrFu === 'kung fu') {
                    return pulledValue < Number(this.requirePullingDude().value);
                }
                return pulledValue >= Number(this.pullDifficulty);
            },
            successHandler: () => {
                if(player.unscriptedPull) {
                    player.unscriptedPull.isSuccessful = true;
                }
            },
            failHandler: () => {
                if(player.unscriptedPull) {
                    player.unscriptedPull.isSuccessful = false;
                }
            },
            pullingDude: this.pullingDude,
            pullBonus: skillOrFu !== 'kung fu' ? pullBonus : 0,
            chatCommandDiff: skillOrFu !== 'kung fu' ? `chatcommands with difficulty ${this.pullDifficulty}` :
                `chatcommands with difficulty ${this.requirePullingDude().value}`,
            player: player
        });
        return true;
    }

    private hasCommand(command: string): command is CommandName {
        return Object.prototype.hasOwnProperty.call(this.commands, command);
    }

    private requireAutomaton() {
        if(!this.game.automaton) {
            throw new TypeError('A Solo chat command requires an automaton');
        }
        return this.game.automaton;
    }

    private requireShootout() {
        if(!this.game.shootout) {
            throw new TypeError('A posse command requires a shootout');
        }
        return this.game.shootout;
    }

    private requirePullingDude() {
        if(!this.pullingDude) {
            throw new TypeError('A skill pull requires its dude');
        }
        return this.pullingDude;
    }

    determineModifier(arg: string | null | undefined): Modifier {
        if(typeof(arg) === 'string') {
            if(arg === '+') {
                return { mod: 1, text: '+1' };
            }
            if(arg === '-') {
                return { mod: -1, text: '-1' };
            }
            if(arg.startsWith('+')) {
                return { mod: this.getNumberOrDefault(arg, 1), text: arg };
            }
            if(arg.startsWith('-')) {
                return { mod: this.getNumberOrDefault(arg, -1, true), text: arg };
            }
        }
        return { set: this.getNumberOrDefault(arg, 1, true), text: arg };
    }
}

type ResetStat = 'suit' | 'value' | 'bullets' | 'influence' | 'control' | 'upkeep' | 'production';
function isResetStat(stat: string): stat is ResetStat {
    return ['suit', 'value', 'bullets', 'influence', 'control', 'upkeep', 'production'].includes(stat);
}
function modifierDelta(modifier: Modifier, value: NumericStat): number {
    if(modifier.set !== undefined && modifier.set !== null) {
        return modifier.set - Number(value);
    }
    if(modifier.mod === undefined) {
        throw new TypeError('A stat change requires its modifier');
    }
    return modifier.mod;
}
function runWindowCommand(window: import('./types/playWindows.js').PlayWindowState<Player>, name: 'onPass' | 'onDone', player: Player) {
    const handler: unknown = Reflect.get(window, name);
    if(typeof handler !== 'function') {
        throw new TypeError('A play window requires its command handler');
    }
    Reflect.apply(handler, window, [player]);
}
function requireOutfit(player: Player) {
    if(!player.outfit) {
        throw new TypeError('Adding a token requires its outfit');
    }
    return player.outfit;
}
function requireCard(card: Target | Target[] | undefined): DrawCard {
    if(!(card instanceof DrawCard)) {
        throw new TypeError('A chat command requires one physical card');
    }
    return card;
}
function requireDude(card: DrawCard): DudeCard {
    if(!(card instanceof DudeCard)) {
        throw new TypeError('This chat command requires a dude');
    }
    return card;
}
export = ChatCommands;
