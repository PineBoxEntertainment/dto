import type { CardData, EventData, PackData } from '../../contracts/data';
import type { ApiStatus as ApiState } from '../../reducers/state';
import type { EventWrite } from '../../contracts/api';
import React from 'react';

import Input from '../../Components/Form/Input';
import Typeahead from '../../Components/Form/Typeahead';
import TextArea from '../../Components/Form/TextArea';
import ApiStatus from '../../Components/Site/ApiStatus';

interface Props { cards: Record<string, CardData>; packs: PackData[]; event?: EventData;
    apiState?: ApiState; navigate: (path: string) => void; onEventSave?: (event: EventWrite) => void }
interface EditorState { eventId?: string; name: string; restricted: string[]; banned: string[];
    restrictedListText: string; bannedListText: string; cardToAdd?: CardData }
type Lists = { textProperty: 'restrictedListText' | 'bannedListText'; arrayProperty: 'restricted' | 'banned' };
class EventEditor extends React.Component<Props, EditorState> {
    constructor(props: Props) {
        super(props);

        const event: Partial<EventData> = props.event || { restricted: [], banned: [] };
        this.state = {
            eventId: event._id,
            name: event.name || '',
            restricted: [...(event.restricted || [])],
            banned: [...(event.banned || [])],
            restrictedListText: this.formatListText(props.cards, event.restricted),
            bannedListText: this.formatListText(props.cards, event.banned)
        };
    }

    getEventFromState(): EventWrite {
        return {
            _id: this.state.eventId,
            name: this.state.name,
            restricted: this.state.restricted,
            banned: this.state.banned
        };
    }

    formatListText(cards: Record<string, CardData>, cardCodes?: string[]) {
        return (cardCodes || []).map(code => cards[code] ? this.formatCardListItem(cards[code]) + '\n' : code + '\n').join('');
    }
    formatCardListItem(card: CardData) {
        return card.title + (card.pack_code ? ' (' + card.pack_code + ')' : '');
    }
    onChange(_field: 'name', event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ name: event.currentTarget.value });
    }

    addCardChange(selectedCards: CardData[]) {
        this.setState({ cardToAdd: selectedCards[0] });
    }

    handleAddCard({ event, textProperty, arrayProperty }: Lists & { event: React.MouseEvent<HTMLAnchorElement> }) {
        event.preventDefault();

        if(!this.state.cardToAdd || !this.state.cardToAdd.title) {
            return;
        }

        let cardList = this.state[textProperty];
        cardList += `${this.formatCardListItem(this.state.cardToAdd)}\n`;

        const cards = [...this.state[arrayProperty]];
        this.addCard(cards, this.state.cardToAdd);
        this.setState(previous => ({ ...previous, ...(textProperty === 'restrictedListText' ? { restrictedListText: cardList, restricted: cards } : { bannedListText: cardList, banned: cards }) }));
    }

    handleCardListChange({ event, textProperty }: Lists & { event: React.ChangeEvent<HTMLTextAreaElement> }) {
        const split = event.target.value.split('\n');
        const cards: string[] = [];

        for(const line of split) {
            const card = this.parseCardLine(line);
            if(card) {
                this.addCard(cards, card);
            }
        }

        this.setState(previous => ({ ...previous, ...(textProperty === 'restrictedListText' ? { restrictedListText: event.currentTarget.value, restricted: cards } : { bannedListText: event.currentTarget.value, banned: cards }) }));
    }

    parseCardLine(line: string) {
        const pattern = /^([^()]+)(\s+\((.+)\))?$/;

        const match = line.trim().match(pattern);
        if(!match) {
            return null;
        }

        const cardName = match[1].trim().toLowerCase();
        const packName = match[3] && match[3].trim().toLowerCase();
        const pack = packName && this.props.packs.find(pack => pack.code.toLowerCase() === packName || pack.name.toLowerCase() === packName);
        const cards = Object.values(this.props.cards);

        const matchingCards = cards.filter(card => {
            if(pack) {
                return pack.code === card.pack_code && card.title.toLowerCase() === cardName;
            }

            return card.title.toLowerCase() === cardName;
        });

        matchingCards.sort((a, b) => this.compareCardByReleaseDate(a, b));

        return matchingCards[0];
    }

    compareCardByReleaseDate(a: CardData, b: CardData) {
        const packA = this.props.packs.find(pack => pack.code === a.pack_code);
        const packB = this.props.packs.find(pack => pack.code === b.pack_code);

        const dateA = packA?.available;
        const dateB = packB?.available;
        if(!dateA) {
            return dateB ? 1 : 0;
        }
        if(!dateB) {
            return -1;
        }
        return dateA.localeCompare(dateB);
    }

    addCard(list: string[], card: CardData) {
        list.push(card.code);
    }

    handleSaveClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.onEventSave) {
            this.props.onEventSave(this.getEventFromState());
        }
    }

    handleCancelClick() {
        this.props.navigate('/events');
    }

    render() {
        const allCards = Object.values(this.props.cards);

        return (
            <div>
                <ApiStatus apiState={ this.props.apiState } successMessage='Deck saved successfully.' />

                <form className='form form-horizontal'>
                    <Input name='name' label='Event Name' labelClass='col-sm-3' fieldClass='col-sm-9' placeholder='Event Name'
                        type='text' onChange={ this.onChange.bind(this, 'name') } value={ this.state.name } />

                    <Typeahead label='Card' labelClass={ 'col-sm-3 col-xs-2' } fieldClass='col-sm-4 col-xs-5' labelKey={ this.formatCardListItem } options={ allCards }
                        id='event-editor' onChange={ this.addCardChange.bind(this) }>
                        <div className='col-xs-1 no-x-padding'>
                            <div className='btn-group'>
                                <button className='btn btn-primary dropdown-toggle' data-toggle='dropdown' aria-haspopup='true' aria-expanded='false'>
                                    Add <span className='caret' />
                                </button>
                                <ul className='dropdown-menu'>
                                    <li><a href='#' onClick={ event => this.handleAddCard({ event, textProperty: 'restrictedListText', arrayProperty: 'restricted' }) }>Add to restricted</a></li>
                                    <li><a href='#' onClick={ event => this.handleAddCard({ event, textProperty: 'bannedListText', arrayProperty: 'banned' }) }>Add to banned</a></li>
                                </ul>
                            </div>
                        </div>
                    </Typeahead>
                    <TextArea label='Restricted List' labelClass='col-sm-3' fieldClass='col-sm-9' rows='10' value={ this.state.restrictedListText }
                        onChange={ event => this.handleCardListChange({ event, textProperty: 'restrictedListText', arrayProperty: 'restricted' }) } />
                    <TextArea label='Banned List' labelClass='col-sm-3' fieldClass='col-sm-9' rows='4' value={ this.state.bannedListText }
                        onChange={ event => this.handleCardListChange({ event, textProperty: 'bannedListText', arrayProperty: 'banned' }) } />

                    <div className='form-group'>
                        <div className='col-sm-offset-3 col-sm-8'>
                            <button type='submit' className='btn btn-primary' onClick={ this.handleSaveClick.bind(this) }>Save { this.props.apiState && this.props.apiState.loading && <span className='spinner button-spinner' /> }</button>
                            <button type='button' className='btn btn-primary' onClick={ this.handleCancelClick.bind(this) }>Cancel</button>
                        </div>
                    </div>
                </form>
            </div>
        );
    }
}

export default EventEditor;
