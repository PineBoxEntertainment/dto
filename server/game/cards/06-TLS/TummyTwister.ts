import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { requireContext, requireDude } from '../../types/cardScripts.js';
import SimultaneousEvents = require('../../SimultaneousEvents.js');
import { requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class TummyTwister extends ActionCard {
    static code = '10037';
    private saveDeed?: DrawCard;
    private concurrentMoves(event: CardScriptEvent<'onDudeMoved'>): CardScriptEvent<'onDudeMoved'>[] {
        if (!event.parentEvent) {
            return [event];
        }
        if (!(event.parentEvent instanceof SimultaneousEvents)) {
            throw new TypeError('Expected simultaneous movement events');
        }
        return event.parentEvent.activeChildEvents.filter((child): child is CardScriptEvent<'onDudeMoved'> => child.name === 'onDudeMoved');
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.parent && isDudeCard(this.parent),
            effect: ability.effects.modifyUpkeep(1)
        });
        this.traitReaction<CardScriptEvent<'onDudeMoved'>>({
            location: 'play area',
            ignoreActionCosts: true,
            when: {
                onDudeMoved: event => this.parent && this.parent.getType() === 'deed' &&
                    event.target === this.parent.gamelocation &&
                    this.concurrentMoves(event)[0] === event
            },
            handler: context => {
                this.saveDeed = requireCard(this.parent);
                if (context.event.parentEvent) {
                    const buttons = this.concurrentMoves(context.event)
                        .filter(event => event.name === 'onDudeMoved' && event.target === requireContext(this.saveDeed).gamelocation)
                        .map(event => {
                        return { text: event.card.title, method: 'tummyTwisterInfect', arg: event.card.uuid };
                    });
                    if (buttons.length === 1) {
                        this.tummyTwisterInfect(context.player, context.event.card.uuid);
                    }
                    else {
                        this.game.promptWithMenu(requireContext(this.game.getFirstPlayer()), this, {
                            activePrompt: {
                                menuTitle: 'What Dude will get Tummy Twister?',
                                buttons
                            },
                            source: this
                        });
                    }
                }
                else {
                    this.tummyTwisterInfect(context.player, context.event.card.uuid);
                }
            }
        });
        this.action({
            title: 'Tummy Twister',
            playType: 'noon',
            condition: () => !this.parent,
            target: {
                activePromptTitle: 'Select deed to infect',
                cardCondition: { location: 'play area', controller: 'any' },
                cardType: 'deed'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.attach(this, chosenTarget, 'ability', () => {
                    this.game.addMessage('{0} uses {1} to infect {2}', context.player, this, chosenTarget);
                });
            }
        });
    }
    tummyTwisterInfect(player: Player, arg: string) {
        const cardToBeInfected = requireDude(this.game.findCardInPlayByUuid(arg));
        cardToBeInfected.controller.attach(this, cardToBeInfected, 'ability', () => {
            this.game.addMessage('{0}\'s dude {1} contracts {2} at {3}', cardToBeInfected.controller, cardToBeInfected, this, this.saveDeed);
        });
        return true;
    }
}
export = TummyTwister;
