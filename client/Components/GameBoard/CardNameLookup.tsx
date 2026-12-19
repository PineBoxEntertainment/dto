import React from 'react';
import type {CardData} from '../../contracts/data';
import TypeaheadLookup from './TypeaheadLookup';
export default function CardNameLookup({cards, onValueSelected}: {cards: Record<string,CardData>; onValueSelected?: (value: string) => void}) {
    return <TypeaheadLookup id='card-name-lookup' values={ [...new Set(Object.values(cards).map(card => card.title))].sort() } multiple={ false } onValuesSelected={ values => onValueSelected?.(values[0] || '') }/>;
}
