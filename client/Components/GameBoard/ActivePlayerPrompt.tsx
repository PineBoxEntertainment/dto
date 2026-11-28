import type {PromptState, PromptButton, PromptCard} from '../../contracts/game';
import type {CardData} from '../../contracts/data';
interface Props {cards: Record<string,CardData>; buttons?: PromptButton[]; controls?: PromptState['controls']; promptInfo?: PromptState['promptInfo']; promptText?: string; promptTitle?: string; phase?: string; timerLimit?: number; timerStartTime?: Date; stopAbilityTimer: () => void; onButtonClick?: (button: PromptButton) => void; onMouseOver?: (card: PromptCard) => void; onMouseOut?: () => void; onTitleClick?: () => void}
import React from 'react';
import Draggable from 'react-draggable';

import CardPrompt from './CardPrompt';
import AbilityTimer from './AbilityTimer';
import CardNameLookup from './CardNameLookup';
import TypeaheadLookup from './TypeaheadLookup';
import { processKeywords } from './MessagesTokens';

class ActivePlayerPrompt extends React.Component<Props> {
    promptNode = React.createRef<HTMLDivElement>();
    onButtonClick(event: React.MouseEvent, button: PromptButton) {
        event.preventDefault();

        this.props.stopAbilityTimer();

        if(this.props.onButtonClick) {
            this.props.onButtonClick?.(button);
        }
    }

    onCancelTimerClick(event: React.MouseEvent, button: PromptButton) {
        event.preventDefault();

        this.props.stopAbilityTimer();

        if(button.method || button.arg) {
            this.props.onButtonClick?.(button);
        }
    }

    onMouseOver(event: React.MouseEvent, card?: PromptCard) {
        if(card && this.props.onMouseOver) {
            this.props.onMouseOver(card);
        }
    }

    onMouseOut(event: React.MouseEvent, card?: PromptCard) {
        if(card && this.props.onMouseOut) {
            this.props.onMouseOut();
        }
    }

    getInfoArea() {
        if(!this.props.promptInfo) {
            return;
        }
        switch(this.props.promptInfo.type) {
            case 'info':
                return (<div className='menu-pane-source'>
                    <div className='alert alert-info'>
                        <span className='glyphicon glyphicon-info-sign' />&nbsp;
                        { processKeywords(this.props.promptInfo.message) }
                    </div>
                </div>);
            case 'danger':
                return (<div className='menu-pane-source'>
                    <div className='alert alert-danger'>
                        <span className='glyphicon glyphicon-exclamation-sign' />&nbsp;
                        { processKeywords(this.props.promptInfo.message) }
                    </div>
                </div>);
            case 'warning':
                return (<div className='menu-pane-source'>
                    <div className='alert alert-warning'>
                        <span className='glyphicon glyphicon-warning-sign' />&nbsp;
                        { processKeywords(this.props.promptInfo.message) }
                    </div>
                </div>);
            default:
                break;
        }
    }

    getButtons() {
        let buttonIndex = 0;

        const buttons: React.ReactNode[] = [];

        if(!this.props.buttons) {
            return null;
        }

        for(const button of this.props.buttons) {
            if(button.timer) {
                continue;
            }

            let className = 'btn btn-default prompt-button';

            const clickCallback = button.timerCancel ? (event: React.MouseEvent) => this.onCancelTimerClick(event, button) :
                (event: React.MouseEvent) => this.onButtonClick(event, button);

            if(button.menuIcon) {
                className += ' glyphicon glyphicon-' + button.menuIcon;
            }

            const option = (
                <button key={ button.command + buttonIndex.toString() }
                    className={ className }
                    onClick={ clickCallback }
                    onMouseOver={ event => this.onMouseOver(event, button.card) }
                    onMouseOut={ event => this.onMouseOut(event, button.card) }
                    disabled={ button.disabled }> { button.icon && <div className={ `with-background thronesicon thronesicon-${button.icon}` } /> } { button.text }</button>);

            buttonIndex++;

            buttons.push(option);
        }

        return buttons;
    }

    handleLookupValueSelected(command: string | undefined, method: string | undefined, promptId: string | undefined, cardName: string | string[]) {
        if(this.props.onButtonClick) {
            this.props.onButtonClick({ command: command, arg: cardName, method: method, promptId: promptId });
        }
    }

    getControls() {
        if(!this.props.controls) {
            return null;
        }

        return this.props.controls.map((control,index) => {
            switch(control.type) {
                case 'card-image':
                    return (
                        <CardPrompt key={ index }
                            onMouseOut={ this.props.onMouseOut }
                            onMouseOver={ this.props.onMouseOver }
                            source={ control.source } />);
                case 'targeting':
                    return (
                        <CardPrompt key={ index }
                            onMouseOut={ this.props.onMouseOut }
                            onMouseOver={ this.props.onMouseOver }
                            source={ control.source }
                            targets={ control.targets } />);
                case 'card-name':
                    return <CardNameLookup key={ index } cards={ this.props.cards } onValueSelected={ this.handleLookupValueSelected.bind(this, control.command, control.method, control.promptId) } />;
                case 'trait-name':
                    return <TypeaheadLookup key={ index } id='trait-name-lookup' values={ [...new Set(Object.values(this.props.cards).flatMap(card => (card.keywords || '').split('.').map(keyword => keyword.trim()).filter(Boolean)))] } onValuesSelected={ this.handleLookupValueSelected.bind(this, control.command, control.method, control.promptId) } />;
            }
        });
    }

    render() {
        let promptTitle;

        if(this.props.promptTitle) {
            promptTitle = (<div className='menu-pane-source'>{ this.props.promptTitle }</div>);
        }

        let timer = null;

        const promptText: React.ReactNode[] = [];
        if(this.props.promptText && this.props.promptText.includes('\n')) {
            const split = this.props.promptText.split('\n');
            for(const [index, token] of split.entries()) {
                promptText.push(token);
                promptText.push(<br key={ index } />);
            }
        } else {
            promptText.push(this.props.promptText);
        }

        if(this.props.timerStartTime) {
            timer = (
                <AbilityTimer startTime={ this.props.timerStartTime } limit={ this.props.timerLimit ?? 0 } />);
        }

        const activePromptBounds = {
            top: -1 * Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0) + 290,
            bottom: 100,
            left: 0,
            right: Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0) - 210
        };

        return (<Draggable nodeRef={ this.promptNode } handle='.prompt-grip'
            bounds={ activePromptBounds }>
            <div ref={ this.promptNode }>
                { timer }
                <div className='prompt-grip' style={ { cursor: 'grab' } }>
                    <div className={ 'phase-indicator ' + this.props.phase } onClick={ this.props.onTitleClick }>
                        { this.props.phase } phase
                    </div>
                </div>
                { promptTitle }
                { this.getInfoArea() }
                <div className='menu-pane'>
                    <div className='panel'>
                        <h4>{ promptText }</h4>
                        { this.getControls() }
                        { this.getButtons() }
                    </div>
                </div>
            </div>
        </Draggable>);
    }
}

export default ActivePlayerPrompt;
