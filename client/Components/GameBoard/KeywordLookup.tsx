import React from 'react';
import {isVisibleCard} from '../../contracts/game';
import type {CardView} from '../../contracts/game';
import TypeaheadLookup from './TypeaheadLookup';
export default function KeywordLookup({cards = [], onKeywordsSelected, selectedKeywords}: {cards?: CardView[]; onKeywordsSelected?: (keywords: string[]) => void; selectedKeywords?: string[] | null}) {
    const keywords = cards.flatMap(card => isVisibleCard(card) ? card.printedStats?.keywords || [] : []);
    return <TypeaheadLookup id='keyword-lookup' values={ [...new Set(keywords)].sort() } onValuesSelected={ onKeywordsSelected } defaultSelected={ selectedKeywords || [] } buttonTitle='Set' autoFocus />;
}
