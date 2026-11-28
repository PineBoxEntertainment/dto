import type { VisibilityCard, VisibilityPlayer, VisibilityGame, VisibilityRule } from './types/visibility.js';

const OpenInformationLocations = ['being played', 'dead pile', 'discard pile', 'out of game', 'play area'];

class CardVisibility<Card extends VisibilityCard = VisibilityCard, Player extends VisibilityPlayer = VisibilityPlayer,
    Game extends VisibilityGame<Player> = VisibilityGame<Player>> {
    rules: VisibilityRule<Card, Player>[];
    constructor(public game: Game) {
        this.rules = [
            card => this.isPublicRule(card),
            card => this.isSetupRule(card),
            (card, player) => this.isControllerRule(card, player),
            (card, player) => this.isSpectatorRule(card, player),
            (card, player) => this.isDrawHandRule(card, player),
            (card, player) => this.isSoloRule(card, player)
        ];
    }
    isVisible(card: Card, player: Player) {
        return this.rules.some(rule => rule(card, player));
    }
    addRule(rule: VisibilityRule<Card, Player>) {
        this.rules.push(rule);
    }
    removeRule(rule: VisibilityRule<Card, Player>) {
        this.rules = this.rules.filter(existing => existing !== rule);
    }
    isDrawHandRule(card: Card, player: Player) {
        return card.location === 'draw hand' && player.drawHandRevealed;
    }
    isPublicRule(card: Card) {
        return !card.facedown && card.location !== undefined && OpenInformationLocations.includes(card.location) &&
            (card.location !== 'play area' || this.game.currentPhase !== 'setup');
    }
    isControllerRule(card: Card, player: Player) {
        return card.controller.equals(player) && (card.location !== 'draw deck' || player.showDeck);
    }
    isSpectatorRule(card: Card, player: Player) {
        return this.game.showHand && player.isSpectator() &&
            (card.location === 'hand' || card.location === 'draw hand');
    }
    isSetupRule(card: Card) {
        return card.location === 'play area' && this.game.currentPhase === 'setup' &&
            (this.game.getPlayers().every(player => player.readyToStart) || card.getType() === 'outfit' || card.getType() === 'legend');
    }
    isSoloRule(card: Card, _player: Player) {
        return this.game.isSolo() && (card.location === 'hand' || card.location === 'draw hand');
    }
}

export = CardVisibility;
