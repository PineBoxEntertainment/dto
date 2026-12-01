import React, {StrictMode} from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {Provider} from 'react-redux';
import GameBoard from './GameBoard';
import {createAppStore} from '../../configureStore.base';
import * as actions from '../../actions';
import type {RunningGameState, PlayerView, CardView} from '../../contracts/game';
import {defaultTownSquare} from '../../contracts/game';
import type {UserDetails} from '../../contracts/data';
jest.mock('react-dnd', () => ({useDrag: () => [{isDragging:false, dragOffset:null}, jest.fn(), jest.fn()], useDrop: () => [{}, jest.fn()]}));
afterEach(() => jest.useRealTimers());
const card: CardView = {uuid:'known',code:'01001',title:'Known',type_code:'outfit',facedown:false,tokens:{},classType:'card'};
const hidden: CardView = {uuid:'hidden',facedown:true,tokens:{}};
const player: PlayerView = {classType:'player',id:'Alice',name:'Alice',disconnected:false,cardPiles:{cardsInPlay:[card],drawDeck:[],hand:[card],drawHand:[],discardPile:[],deadPile:[],beingPlayed:[]},outfit:card,locations:[{uuid:card.uuid,order:0}],effects:[],stats:{ghostrock:5},timerSettings:{windowTimer:3},user:{username:'Alice',isAutomaton:false},buttons:[{text:'Done',command:'menuButton',arg:'done'}]};
const game: RunningGameState = {id:'game',name:'Test',owner:'Alice',createdAt:'2026-10-20T12:00:00Z',started:true,players:{Alice:player},spectators:[],messages:[],shootout:null,round:0,gameTimeLimitStarted:false};
const user: UserDetails = {username:'Alice',email:'a@example.com',permissions:{},settings:{showBgTexture:true},avatarLink:'',discord:{},blockList:[]};
function storeFor(currentGame = game, username = 'Alice', settings = user.settings) {
    const base = createAppStore().getState();
    return createAppStore({...base,lobby:{...base.lobby,currentGame},account:{...base.account,user:{...user,username,settings}},cards:{...base.cards,cards:{'01001':{code:'01001',title:'Known',type:'Outfit',type_code:'outfit'}}}});
}
test('a missing seat renders safely without inventing player or card identity; replay cleans timers', () => {
    jest.useFakeTimers();const store = storeFor();
    const {container,unmount} = render(<StrictMode><Provider store={ store }><GameBoard/></Provider></StrictMode>);
    expect(screen.getByText('Noone')).toBeInTheDocument();
    expect(store.getState().navigation.context?.map(item=>item.text)).toContain('Concede');
    expect(container.querySelector('img[src="/img/undefined.jpg"]')).toBeNull();
    act(() => jest.advanceTimersByTime(1000));
    unmount();
    // react-draggable schedules one frame to remove document selection styles on disposal.
    act(() => jest.advanceTimersByTime(16));
    expect(jest.getTimerCount()).toBe(0);jest.useRealTimers();
});
test('spectators see reduced hands and no player settings or concede action', () => {
    const store = storeFor({...game,players:{Alice:{...player,cardPiles:{...player.cardPiles,hand:[hidden]}}}},'Viewer');
    const {container} = render(<Provider store={ store }><GameBoard/></Provider>);
    expect(container.querySelector('.panel.hand .card-image')).toHaveAttribute('src','/img/cards/cardback.jpg');
    expect(screen.queryByRole('button',{name:/Settings$/})).toBeNull();
    expect(store.getState().navigation.context?.map(item=>item.text)).not.toContain('Concede');
});
test('board projections leave incoming state untouched and count new messages while hidden', () => {
    Object.freeze(player);Object.freeze(player.cardPiles);
    const previousMessages = [{date:'now',message:'Previous message'}];
    const store = storeFor({...game,messages:previousMessages});const {container} = render(<Provider store={ store }><GameBoard/></Provider>);
    fireEvent.click(container.querySelector('.chat-status')!);
    act(()=>{
        store.dispatch(actions.receiveGameState({...game,messages:[...previousMessages,{date:'now',message:'New message'}]}, 'Alice'));
    });
    expect(container.querySelector('.chat-badge')).toHaveTextContent('1');
    fireEvent.click(container.querySelector('.chat-status')!);expect(screen.getByText('New message')).toBeInTheDocument();
    expect(container.querySelector('.chat-badge')).toBeEmptyDOMElement();
    expect(player).not.toHaveProperty('showBgTexture');
});

test('the effects panel resolves a hovered card against the latest snapshot', () => {
    const initial = {...card,effects:[{duration:'untilEndOfPhase',title:'Before update'}]};
    const withCard = (card: CardView): RunningGameState => ({...game,players:{Alice:{...player,cardPiles:{...player.cardPiles,cardsInPlay:[card],hand:[card]}}}});
    const store = storeFor(withCard(initial));const {container} = render(<Provider store={ store }><GameBoard/></Provider>);
    fireEvent.mouseOver(container.querySelector('.panel.hand .card-image')!);
    fireEvent.click(container.querySelector('.player-stats-row:not(.other-side) .settings button:last-child')!);
    expect(screen.getByText('Before update')).toBeInTheDocument();
    act(()=>{
        store.dispatch(actions.receiveGameState(withCard({...initial,effects:[{duration:'untilEndOfPhase',title:'After update'}]}),'Alice'));
    });
    expect(screen.getByText('After update')).toBeInTheDocument();expect(screen.queryByText('Before update')).toBeNull();
});

test('Town Square updates controller, totals, and attachments together and preserves Totems after control ends', () => {
    const totem: CardView = {...card,uuid:'totem',code:'09033',title:'Spirit Trail',type_code:'spell',attached:true,gamelocation:'townsquare'};
    const current: RunningGameState = {...game,townsquare:{...defaultTownSquare,controllable:true,control:1,
        controller:{id:'Alice',name:'Alice'},attachments:[totem]},
    players:{Alice:{...player,stats:{...player.stats,control:1}}}};
    const store = storeFor(current);const {container} = render(<Provider store={ store }><GameBoard/></Provider>);
    expect(screen.getByRole('status')).toHaveTextContent('Controlled by Alice');
    expect(container.querySelector('.townsquare-wrapper')).toHaveClass('townsquare-controlled-friendly');
    expect(container.querySelector('.townsquare-attachments .card-image')).toHaveAttribute('src','/img/cards/09033.jpg');
    expect(container.querySelector('.player-stats-row:not(.other-side) .state.control')).toHaveTextContent('1');
    act(()=>store.dispatch(actions.receiveGameState({...current,townsquare:{...defaultTownSquare,attachments:[totem]},
        players:{Alice:{...player,stats:{...player.stats,control:0}}}},'Alice')));
    expect(screen.getByRole('status')).not.toHaveTextContent('Controlled by');
    expect(screen.getByRole('status')).not.toHaveTextContent('CP');
    expect(container.querySelector('.townsquare-wrapper')).not.toHaveClass('townsquare-controlled-friendly');
    expect(container.querySelector('.townsquare-attachments .card-image')).toBeInTheDocument();
    expect(container.querySelector('.player-stats-row:not(.other-side) .state.control')).toHaveTextContent('0');
});

test.each(['Alice','Bob','Viewer'])('Town Square names the controller for seat %s, including without textures', username => {
    const bob: PlayerView = {...player,id:'Bob',name:'Bob',user:{username:'Bob',isAutomaton:false}};
    const store = storeFor({...game,players:{Alice:player,Bob:bob},townsquare:{...defaultTownSquare,controllable:true,control:1,
        controller:{id:'Bob',name:'Bob with a long displayed name'}}},username,{showBgTexture:false});
    const {container} = render(<Provider store={ store }><GameBoard/></Provider>);
    expect(screen.getByRole('status')).toHaveTextContent('Controlled by Bob with a long displayed name');
    const relation = username === 'Viewer' ? 'neutral' : username === 'Bob' ? 'friendly' : 'opposing';
    expect(container.querySelector('.townsquare-wrapper')).toHaveClass(`townsquare-controlled-${relation}`);
    expect(container.querySelector('.townsquare-bg')).toBeNull();
});
