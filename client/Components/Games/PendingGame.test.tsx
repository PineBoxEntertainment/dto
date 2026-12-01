import React from 'react';
import {act,fireEvent,render,screen,within} from '@testing-library/react';
import {Provider} from 'react-redux';
import PendingGame from './PendingGame';
import {createAppStore} from '../../configureStore.base';
import type {PendingGameState} from '../../contracts/game';
import type {UserDetails} from '../../contracts/data';
import $ from 'jquery';
jest.mock('../Decks/DeckStatus', () => ({__esModule:true,default:()=>null}));
jest.mock('../../actions', () => {
    const original = jest.requireActual<typeof import('../../actions')>('../../actions');
    const noop = ()=>({type:'SOCKET_MESSAGE_SENT',message:'test'});
    return {...original,loadDecks:jest.fn(noop),loadStandaloneDecks:jest.fn(noop)};
});
jest.mock('jquery', () => {
    const events = new Map<string, Set<(event: Event)=>void>>();
    const trigger = (name:string)=>{
        const event = new Event(name);Object.defineProperty(event,'target',{value:globalThis.document.getElementById('decks-modal')});
        events.get(name)?.forEach(callback=>callback(event));
    };
    const modal = jest.fn((action:string)=>{
        const element = globalThis.document.getElementById('decks-modal');
        if(action === 'show') {
            element?.classList.add('in');
        } else {
            trigger('hide.bs.modal');element?.classList.remove('in');
        }
    });
    const api = {modal,on:(name:string,callback:(event: Event)=>void)=>{
        if(!events.has(name)) {
            events.set(name,new Set());
        }events.get(name)!.add(callback);
    },off:(name:string,callback:(event:Event)=>void)=>events.get(name)?.delete(callback)};
    return {__esModule:true,default:Object.assign(()=>api,{events,modal,trigger})};
});
test('rapid personal-to-automaton selection waits for full modal closure and cleans its handlers',()=>{
    const user: UserDetails = {username:'Alice',email:'a@example.com',settings:{},permissions:{},avatarLink:'',discord:{},blockList:[]};
    const game: PendingGameState = {id:'game',name:'Solo',owner:'Alice',createdAt:'now',gameType:'solo',players:{Alice:{id:'Alice',name:'Alice',deck:{}}},spectators:[],soloPlayer:{name:'Bot',isAutomaton:true}};
    const base = createAppStore().getState();
    const outfit = {code:'01001',title:'Outfit',type:'Outfit',type_code:'outfit' as const};
    const store = createAppStore({...base,account:{...base.account,user},lobby:{...base.lobby,currentGame:game},cards:{...base.cards,decks:[{_id:'mine',name:'My deck',outfit,drawCards:[]}],standaloneDecks:[{_id:'solo',name:'Bot deck',standaloneDeckId:'testSolo',outfit,drawCards:[]}]}});
    const adapter = $ as typeof $ & {events:Map<string,Set<(event:Event)=>void>>;modal:jest.Mock;trigger:(name:string)=>void};
    const {container,unmount} = render(<Provider store={ store }><PendingGame/></Provider>);
    const rows = container.querySelectorAll('.player-row');
    fireEvent.click(within(rows[0] as HTMLElement).getByText('Select deck...'));
    expect(adapter.modal).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('My deck'));
    expect(adapter.modal).toHaveBeenLastCalledWith('hide');
    fireEvent.click(within(rows[1] as HTMLElement).getByText('Select deck...'));
    expect(adapter.modal).toHaveBeenCalledTimes(2);
    act(()=>adapter.trigger('hidden.bs.modal'));
    expect(adapter.modal).toHaveBeenCalledTimes(3);expect(adapter.modal).toHaveBeenLastCalledWith('show');
    expect(screen.getByText('Bot deck')).toBeInTheDocument();expect(screen.queryByText('My deck')).toBeNull();
    unmount();expect([...adapter.events.values()].every(handlers=>handlers.size === 0)).toBe(true);
});
