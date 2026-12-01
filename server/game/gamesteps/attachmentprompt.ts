import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {PutIntoPlayOptions} from '../types/movementActions.js';
import type {PlayingType} from '../types/reducers.js';
interface AttachmentParameters extends PutIntoPlayOptions {scientist?: DudeCard}
type Completed = (attachment: DrawCard, target: DrawCard | TownsquareCard, parameters: AttachmentParameters) => unknown;
function requireAttachmentTarget(card: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined): DrawCard | TownsquareCard {
    if(!card || Array.isArray(card)) {
        throw new TypeError('An attachment requires one target');
    }
    if(!('attachments' in card)) {
        throw new TypeError('An attachment target must support physical attachments');
    }
    return card;
}
import PlayingTypes = require('../Constants/PlayingTypes.js');
import UiPrompt = require('./uiprompt.js');

class AttachmentPrompt extends UiPrompt<DrawCard, Player, Game> {
    player: Player;
    attachmentCard: DrawCard;
    params: AttachmentParameters;
    playingType: PlayingType;
    targetLocation: string;
    context: object;
    onAttachCompleted: Completed;

    constructor(game: Game, player: Player, attachmentCard: DrawCard, params: AttachmentParameters = {}, onAttachCompleted: Completed = () => true) {
        super(game);
        this.player = player;
        this.attachmentCard = attachmentCard;
        this.params = params;
        this.playingType = params.playingType || PlayingTypes.Play;
        this.targetLocation = params.target || '';
        this.context = params.context || {};
        this.onAttachCompleted = onAttachCompleted;
    }

    continue() {
        const properties: Parameters<Game['promptForLocation']>[1] = {
            activePromptTitle: 'Select target for attachment',
            cardType: this.attachmentCard.isTotem() ? ['dude', 'location'] : ['dude', 'deed', 'outfit'],
            cardCondition: (card: DrawCard | TownsquareCard) => 'attachments' in card && this.player.canAttach(this.attachmentCard, card, this.playingType) &&
                (this.targetLocation === '' || this.targetLocation === card.gamelocation),
            onSelect: (player: Player, selected: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined) => {
                const card = requireAttachmentTarget(selected);
                player.attach(this.attachmentCard, card, this.playingType, (attachment: DrawCard, target: DrawCard | TownsquareCard) =>
                    this.onAttachCompleted(attachment, target, this.params), this.params.scientist);
                return true;
            },
            onCancel: () => {
                const ability: unknown = Reflect.get(this.context, 'ability');
                if(ability) {
                    if(typeof ability !== 'object' && typeof ability !== 'function') {
                        throw new TypeError('Cancelling attachment play requires an ability');
                    }
                    const unpay: unknown = Reflect.get(ability, 'unpayCosts');
                    if(typeof unpay !== 'function') {
                        throw new TypeError('Attachment cancellation requires an unpay handler');
                    }
                    Reflect.apply(unpay, ability, [this.context]);
                }
            },
            source: this.attachmentCard
        };
        if(this.attachmentCard.isTotem()) {
            this.game.promptForLocation(this.player, properties);
        } else {
            this.game.promptForSelect(this.player, properties);
        }
    }
}

export = AttachmentPrompt;
