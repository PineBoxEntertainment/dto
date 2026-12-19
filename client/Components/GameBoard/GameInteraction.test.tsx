import React, {StrictMode} from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import AbilityTimer from './AbilityTimer';
import TimeLimitClock from './TimeLimitClock';
import Messages from './Messages';
import CardPrompt from './CardPrompt';
import GameChat from './GameChat';
import GameConfiguration from './GameConfiguration';
import CardNameLookup from './CardNameLookup';
import ActivePlayerPrompt from './ActivePlayerPrompt';
import type {UserDetails} from '../../contracts/data';
const user: UserDetails = {username:'Alice',email:'alice@example.com',settings:{windowTimer:5},permissions:{},avatarLink:'',discord:{},blockList:[]};
afterEach(() => jest.useRealTimers());
test('both timers release scheduled work through StrictMode remounts and unmounting', () => {
    jest.useFakeTimers(); jest.setSystemTime(new Date('2026-10-20T12:00:00Z'));
    const {unmount} = render(<StrictMode><AbilityTimer startTime={ new Date() } limit={ 5 }/><TimeLimitClock createdAt='2026-10-20T11:59:00Z' currentRound={ 0 }/></StrictMode>);
    expect(jest.getTimerCount()).toBe(2);
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.getByText('Auto passing in 3...')).toBeInTheDocument();
    expect(screen.getByText('01:02')).toBeInTheDocument();
    unmount(); expect(jest.getTimerCount()).toBe(0);
});
test('wire dates and changing limits update the clock; pause excludes paused time', () => {
    jest.useFakeTimers(); jest.setSystemTime(new Date('2026-10-20T12:00:00Z'));
    const pause = jest.fn(); const props = {createdAt:'2026-10-20T11:50:00Z',currentRound:1,timeLimitStarted:true,timeLimitStartedAt:'2026-10-20T12:00:00Z',timeLimit:60,displayButton:true,onPauseClick:pause};
    const {rerender,unmount} = render(<TimeLimitClock { ...props }/>);
    act(() => jest.advanceTimersByTime(1000)); expect(screen.getByText('00:59')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button'));
    act(() => jest.advanceTimersByTime(3000)); expect(screen.getByText('00:59')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button')); expect(pause).toHaveBeenCalledTimes(2);
    act(() => jest.advanceTimersByTime(1000)); expect(screen.getByText('00:58')).toBeInTheDocument();
    rerender(<TimeLimitClock { ...props } timeLimit={ 120 }/>); expect(screen.getByText('01:58')).toBeInTheDocument();
    unmount(); expect(jest.getTimerCount()).toBe(0);
});
test('plain strings, numeric fragments, alerts and interactive card/player fragments render safely', () => {
    const hover = jest.fn(); const card = {argType:'card' as const,code:'01001',title:'Card title',type:'dude' as const,uuid:'one'};
    render(<Messages messages={ [{date:'now',message:'Plain string'},{date:'now',message:['Value ',0,card,{argType:'player',name:'Alice',role:'user'}]},{date:'now',message:{alert:{type:'warning',message:'Warning GR'}}}] } onCardMouseOver={ hover }/>);
    expect(screen.getByText('Plain string')).toBeInTheDocument(); expect(screen.getByText('Card title').closest('.message')).toHaveTextContent('Value 0');
    expect(screen.getByTitle('Ghost Rock')).toBeInTheDocument(); fireEvent.mouseOver(screen.getByText('Card title'));expect(hover).toHaveBeenCalledWith(card);
});
test('short prompt summaries use title and hide images without identity', () => {
    const {container} = render(<CardPrompt source={ {title:'Hidden',facedown:true} } targets={ [{title:'Known',code:'01001'}] }/>);
    expect(container.querySelector('img')).toHaveAttribute('src','/img/cards/cardback.jpg');
    expect(screen.getByAltText('Known')).toHaveAttribute('src','/img/cards/01001.jpg');
});
test('chat submits once on Enter, clears the input and releases delayed scrolling', () => {
    jest.useFakeTimers(); const send = jest.fn();
    const {container,unmount} = render(<GameChat onSendChat={ send }/>);
    const input = screen.getByPlaceholderText('Chat...'); fireEvent.change(input,{target:{value:'Hello'}}); fireEvent.keyDown(input,{key:'Enter'});
    expect(send).toHaveBeenCalledWith('Hello');expect(send).toHaveBeenCalledTimes(1); expect(input).toHaveValue('');
    fireEvent.scroll(container.querySelector('.messages')!);unmount();expect(jest.getTimerCount()).toBe(0);
});
test('profile reset and timeout controls emit correctly typed settings with optional defaults', () => {
    const toggle = jest.fn();render(<GameConfiguration user={ user } timerSettings={ {windowTimer:3} } onTimerSettingToggle={ toggle }/>);
    fireEvent.click(screen.getByText('Reset from Profile'));expect(toggle.mock.calls).toEqual([['windowTimer',5],['actions',false],['shootoutAbilities',false]]);
    fireEvent.change(screen.getByRole('slider'),{target:{value:'10'}});expect(toggle).toHaveBeenLastCalledWith('windowTimer',10);
});
test('prompt clicks stop the ability timer and retain command argument positions', () => {
    const send = jest.fn(),stop = jest.fn();const button = {text:'Done',command:'menuButton',arg:'done',method:'finish',promptId:'prompt1'};
    render(<ActivePlayerPrompt cards={ {} } buttons={ [button] } stopAbilityTimer={ stop } onButtonClick={ send }/>);
    fireEvent.click(screen.getByText('Done'));expect(stop).toHaveBeenCalledTimes(1);expect(send).toHaveBeenCalledWith(button);
});

test('card-name selection emits one catalogue title rather than an array', async () => {
    const selected = jest.fn();
    render(<CardNameLookup cards={ {known:{code:'01001',title:'Known Dude',type:'Dude',type_code:'dude'}} } onValueSelected={ selected }/>);
    fireEvent.change(screen.getByRole('combobox'),{target:{value:'Known'}});
    fireEvent.click(await screen.findByRole('option'));
    fireEvent.click(screen.getByText('Done'));
    expect(selected).toHaveBeenCalledWith('Known Dude');
});
