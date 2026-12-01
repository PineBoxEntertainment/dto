import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {InnerCard} from './Card';
import CardMenu from './CardMenu';
import CardFilter from './CardFilter';
import DrawHandPanel from './DrawHandPanel';
import KeywordLookup from './KeywordLookup';
import CardPile from './CardPile';
import type {CardView, VisibleCard} from '../../contracts/game';
jest.mock('react-dnd', () => ({useDrag: () => [{isDragging:false, dragOffset:null}, jest.fn(), jest.fn()], useDrop: () => [{}, jest.fn()]}));
const hidden: CardView = {uuid:'hidden', facedown:true, tokens:{}};
const visible: VisibleCard = {uuid:'known', code:'01001', title:'Known', type_code:'dude', facedown:false, tokens:{bounty:2}};
const drag = {isDragging:false, dragOffset:null, connectDragSource: (element: React.ReactElement<React.RefAttributes<HTMLDivElement>>) => element, connectDragPreview: (element: React.ReactElement<React.RefAttributes<HTMLDivElement>>) => element};
test('hidden cards render only the card back and never synthesize identity or counters', () => {
    const {container} = render(<InnerCard { ...drag } card={ hidden } source='play area'/>);
    expect(container.querySelector('.card-image')).toHaveAttribute('src','/img/cards/cardback.jpg');
    expect(container.querySelector('.counters')).toBeNull();
    expect(new InnerCard({...drag, card:hidden, source:'play area'}).getCountersForCard(hidden)).toEqual([]);
});
test('counter changes need actual numbers and tolerate missing printed statistics', () => {
    const card = new InnerCard({...drag, card:visible, source:'play area'});
    expect(card.getCountersForCard(visible)).toEqual([{name:'bounty', count:2, shortName:'B'}]);
    expect(card.getCountersForCard({...visible, control:1, printedStats:{control:0}})).toContainEqual({name:'card-control', count:1, fade:true, shortName:'C'});
});
test('draw-hand ordering never mutates received cards and handles hidden cards', () => {
    const cards = Object.freeze([visible, hidden]);
    const panel = new DrawHandPanel({cards:[...cards]});
    Object.freeze(panel.props.cards);
    expect(panel.getOrderedCards()).toEqual([hidden, visible]);
    expect(panel.props.cards).toEqual([visible,hidden]);
});
test('filter updates copy their previous values', () => {
    // Exercise the real React update path through an exposing child.
    class FilterButtons extends CardFilter {
        render() {
            return <button onClick={ this.handleFilterSuitClick }>Suit</button>;
        }
    }
    const buttonRef = React.createRef<FilterButtons>();
    render(<FilterButtons ref={ buttonRef }/>);
    const previous = buttonRef.current!.state.filter;
    Object.freeze(previous);
    fireEvent.click(screen.getByText('Suit'));
    expect(previous.suit).toBeNull();
    expect(buttonRef.current!.state.filter.suit).toBe('Clubs');
});
test('keyword lookup accepts mixed hidden/visible piles and retains existing selections on Set', () => {
    const selected = jest.fn();
    render(<KeywordLookup cards={ [hidden,{...visible, printedStats:{keywords:['Stud']}}] } selectedKeywords={ ['Stud'] } onKeywordsSelected={ selected }/>);
    fireEvent.click(screen.getByText('Set'));
    expect(selected).toHaveBeenCalledWith(['Stud']);
});
test('disabled card commands cannot be sent', () => {
    const send = jest.fn();
    render(<CardMenu menu={ [{text:'Disabled', disabled:true},{text:'Enabled'}] } onMenuItemClick={ send }/>);
    fireEvent.click(screen.getByText('Disabled'));
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Enabled'));
    expect(send).toHaveBeenCalledTimes(1);
});
test('pile visibility changes notify once per transition, never for a local rerender', () => {
    const changed = jest.fn();
    const cards = [hidden];
    const {rerender} = render(<CardPile cards={ cards } source='draw deck' onPopupChange={ changed } showIfVisible/>);
    rerender(<CardPile cards={ [visible] } source='draw deck' onPopupChange={ changed } showIfVisible/>);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith({source:'draw deck', visible:true});
});
