import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
import type Player = require('../../player.js');
import type DudeCard = require('../../dudecard.js');
class TheSloaneGang extends OutfitCard {
    static code = '01004';
    declare dudesOnAMission?: DudeCard[] | null;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Sloane Gang',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude in Town Square',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    booted: false,
                    condition: card => isDudeCard(card) && (this.game.isTownSquare(card.gamelocation))
                },
                cardType: 'dude',
                gameAction: 'boot'
            },
            message: context => this.game.addMessage('{0} uses {1} to assign mission of holding Town Square to {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                if (!this.dudesOnAMission) {
                    this.dudesOnAMission = [chosenTarget];
                    this.game.once('onSundownAfterVictoryCheck', () => {
                        const missions = this.dudesOnAMission;
                        if (!missions) {
                            throw new TypeError('The Sloane Gang requires its assigned mission dudes');
                        }
                        missions.forEach(dude => this.checkMission(context.player, dude));
                        this.game.once('onPhaseEnded', () => this.dudesOnAMission = null);
                    });
                }
                else {
                    this.dudesOnAMission.push(chosenTarget);
                }
            },
        });
    }
    checkMission(player: Player, dude: DudeCard) {
        if (dude.location !== 'play area') {
            return;
        }
        if (this.game.isTownSquare(dude.gamelocation)) {
            if (Number(dude.control) <= 0) {
                this.game.promptWithMenu(player, this, {
                    activePrompt: {
                        menuTitle: 'Choose one for ' + dude.title,
                        buttons: [
                            { text: 'Gain 1 Ghost Rock', method: 'gainGR', arg: dude.uuid, card: dude },
                            { text: 'Get 1 Control Point', method: 'getControlPoint', arg: dude.uuid, card: dude }
                        ],
                        promptTitle: this.title
                    },
                    source: this
                });
            }
            else {
                this.gainGR(player);
            }
        }
    }
    gainGR(player: Player, dudeUuid?: string) {
        let dude = this.dudesOnAMission?.find(dude => dude.uuid === dudeUuid);
        player.modifyGhostRock(1);
        this.game.addMessage('{0} gains 1 GR because {1} held the Town Square (effect of {2})', player, dude, this);
        return true;
    }
    getControlPoint(player: Player, dudeUuid: string) {
        let dude = this.dudesOnAMission?.find(dude => dude.uuid === dudeUuid);
        if (!dude) {
            throw new TypeError('The Sloane Gang requires the selected mission dude');
        }
        dude.modifyControl(1);
        this.game.addMessage('{0} gains 1 CP because {1} held the Town Square (effect of {2})', player, dude, this);
        return true;
    }
}
export = TheSloaneGang;
