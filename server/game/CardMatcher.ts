import Matcher = require('./Matcher.js');
import type { MatchableCard, MatchingContext, CardCondition, CardMatchProperties, CardPredicate } from './types/selectors.js';

class CardMatcher {
    private static requireAttachments(card: MatchableCard): unknown[] {
        if(!card.attachments) {
            throw new TypeError('An attachment matcher requires an attachment collection');
        }
        return card.attachments;
    }
    private static requirePosseState(card: MatchableCard, method: 'isInLeaderPosse' | 'isInOpposingPosse') {
        const predicate = card[method];
        if(!predicate) {
            throw new TypeError('A posse matcher requires posse state');
        }
        return predicate.call(card);
    }

    static isMatch<Card extends MatchableCard, Context>(card: Card, properties: CardMatchProperties<Card, Context>): boolean | null | undefined {
        return (
            Matcher.containsValue(properties.type, card.getType()) &&
            Matcher.containsValue(properties.booted, card.booted) &&
            Matcher.containsValue(properties.location, card.location) &&
            Matcher.containsValue(properties.title, card.title) &&
            Matcher.anyValue(properties.keyword, keyword => card.hasKeyword(keyword)) &&
            Matcher.allValues(properties.allKeywords, keyword => card.hasKeyword(keyword)) &&
            Matcher.containsValue(properties.unique, card.isUnique()) &&
            Matcher.anyValue(properties.hasAttachments, hasAttachments => hasAttachments === (CardMatcher.requireAttachments(card).length > 0)) &&
            Matcher.anyValue(properties.inLeaderPosse, inLeaderPosse => CardMatcher.requirePosseState(card, 'isInLeaderPosse') === inLeaderPosse) &&
            Matcher.anyValue(properties.inOpposingPosse, inOpposingPosse => CardMatcher.requirePosseState(card, 'isInOpposingPosse') === inOpposingPosse) &&
            Matcher.anyValue(properties.participating, participating => !card.game.shootout || card.isParticipating() === participating) &&
            Matcher.anyValue(properties.wanted, wanted => card.getType() === 'dude' && card.isWanted() === wanted) &&
            Matcher.containsValue(properties.facedown, card.facedown) &&
            Matcher.containsValue(properties.parent, card.parent) &&
            Matcher.anyValue(properties.not, notProperties => !CardMatcher.isMatch(card, notProperties))
        );
    }

    static createMatcher<Card extends MatchableCard = MatchableCard, Context extends MatchingContext | undefined = MatchingContext>(propertiesOrFunc: CardCondition<Card, Context>): CardPredicate<Card, Context> {
        if(typeof(propertiesOrFunc) === 'function') {
            return propertiesOrFunc;
        }

        return function(card, context) {
            return (
                (card.getType() === 'townsquare' || CardMatcher.isMatch(card, propertiesOrFunc)) &&
                Matcher.anyValue(propertiesOrFunc.controller, controller => card.controller.equals(controller) || CardMatcher.attachmentControllerMatches(controller, card, context)) &&
                Matcher.anyValue(propertiesOrFunc.condition, condition => condition(card, context))
            );
        };
    }

    /**
     * Creates a matcher function to determine whether an attachment can be
     * attached to a particular card based on the properties passed. It defaults
     * to only allowing attachments on dudes.
     */
    static createAttachmentMatcher<Card extends MatchableCard = MatchableCard, Context extends MatchingContext = MatchingContext>(properties: CardMatchProperties<Card, Context>): CardPredicate<Card, Context> {
        const defaultedProperties = Object.assign({ type: 'dude' }, properties);
        return function(card, context) {
            return (
                CardMatcher.isMatch(card, defaultedProperties) &&
                Matcher.anyValue(properties.controller, controller => card.controller.equals(controller) || CardMatcher.attachmentControllerMatches(controller, card, context))
            );
        };
    }

    static attachmentControllerMatches<Card extends MatchableCard>(controllerProp: Card['controller'] | 'any' | 'current' | 'opponent', card: Card, context: MatchingContext | undefined): boolean | null | undefined {
        switch(controllerProp) {
            case 'any':
                return true;
            case 'current':
                if(!context) {
                    throw new TypeError('A current-controller matcher requires a context');
                }
                return card.controller.equals(context.player);
            case 'opponent':
                if(!context) {
                    throw new TypeError('An opponent-controller matcher requires a context');
                }
                return !card.controller.equals(context.player);
        }

        return false;
    }
}

declare namespace CardMatcher {
    // Preserve the public type name alongside the CommonJS class export.
    export type CardMatcherProps<Card extends MatchableCard = MatchableCard, Context extends MatchingContext = MatchingContext> = CardMatchProperties<Card, Context>;
}

export = CardMatcher;
