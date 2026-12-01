import RestrictedListRules from 'townsquare-deck-helper/lib/RestrictedList';
import type { EditableDeck } from '../../reducers/state';
import type { CardData, CardReference, RestrictedList as Rules, PackData } from '../../contracts/data';
import type { ImportOptions } from './DeckParser';
import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';
import { validateDeck } from 'townsquare-deck-helper';

import Input from '../Form/Input';
import Select from '../Form/Select';
import Typeahead from '../Form/Typeahead';
import TextArea from '../Form/TextArea';
import ApiStatus from '../Site/ApiStatus';
import RestrictedListDropdown from './RestrictedListDropdown';
import * as actions from '../../actions';
import { lookupCardByName } from './DeckParser';

const plainHeader = /^([^()]+)\((.+)??\)$/;
const bbHeader = /^\[.*?\](.*?)\[.*\]/;
const mdHeader = /^\[(.*)\].*$/;

const lawdogsCode = '01002';

interface OwnProps { deck?: EditableDeck; onDeckSave?: (deck: EditableDeck) => void; onDeckUpdated?: (deck: EditableDeck) => void }
interface State { deckId?: string; deckName: string; drawCards: EditableDeck['drawCards']; outfit?: CardReference;
    legend?: CardReference | null; cardList: string; numberToAdd: number | string; cardToAdd?: CardData;
    status?: EditableDeck['status']; onlyUnrestricted?: boolean; validation: { deckname: string; cardToAdd: string } }
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class DeckEditor extends TimedComponent<Props, State> {
    static displayName = 'DeckEditor';
    constructor(props: Props) {
        super(props);
        this.onOnlyUnrestrictedClick = this.onOnlyUnrestrictedClick.bind(this);

        const initialState: State = {
            cardList: '',
            deckName: 'New Deck',
            drawCards: [],
            outfit: props.outfits && props.outfits[lawdogsCode],
            numberToAdd: 1,
            validation: {
                deckname: '',
                cardToAdd: ''
            }
        };

        if(props.deck) {
            initialState.deckId = props.deck._id;
            initialState.deckName = props.deck.name;
            initialState.drawCards = props.deck.drawCards;
            initialState.outfit = props.deck.outfit;
            initialState.legend = props.deck.legend;
            initialState.status = props.deck.status;

            let cardList = '';
            for(const card of props.deck.drawCards) {
                cardList += this.formatCardListItem(card) + '\n';
            }
            initialState.cardList = cardList;
        }
        this.state = initialState;
    }

    componentDidMount() {
        this.triggerDeckUpdated();
    }

    componentDidUpdate(previous: Props) {
        if(previous.outfits === this.props.outfits) {
            return;
        }
        const props = this.props;
        if(props.outfits && !this.state.outfit) {
            this.setState({ outfit: props.outfits[lawdogsCode] }, this.triggerDeckUpdated);
        }
    }

    onOnlyUnrestrictedClick(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ onlyUnrestricted: event.target.checked });
    }

    getDeckFromState(restrictedList?: Rules): EditableDeck {
        const deck: EditableDeck = {
            _id: this.state.deckId,
            name: this.state.deckName,
            outfit: this.state.outfit,
            legend: this.state.legend,
            drawCards: this.state.drawCards
        };

        const selected = restrictedList || this.props.currentRestrictedList;
        const restrictedLists = selected ? [selected] : this.props.restrictedList;
        deck.status = deck.outfit && this.props.packs && restrictedLists?.length
            ? validateDeck({ ...deck, outfit: deck.outfit }, { packs: this.props.packs || [], restrictedLists }) : {};

        return deck;
    }

    triggerDeckUpdated = (restrictedList?: Rules) => {
        const deck = this.getDeckFromState(restrictedList);

        if(this.props.onDeckUpdated) {
            this.props.onDeckUpdated(deck);
        }
    };

    formatCardListItem(card: EditableDeck['drawCards'][number]) {
        if(card.card.custom) {
            const typeCode = card.card.type_code || 'card';
            const typeName = typeCode[0].toUpperCase() + typeCode.slice(1);
            return card.count + ' Custom ' + typeName + ' - ' + card.card.title;
        }

        return card.count + ' ' + card.card.title + (card.starting ? '*' : '') + ' (' + card.card.pack_code + ')';
    }

    onChange(_field: 'deckName', event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ deckName: event.currentTarget.value }, this.triggerDeckUpdated);
    }

    onNumberToAddChange(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ numberToAdd: event.target.value });
    }

    onOutfitChange(selectedOutfit: CardReference | undefined) {
        this.setState({ outfit: selectedOutfit?.code ? selectedOutfit : undefined }, this.triggerDeckUpdated);
    }

    onLegendChange(selectedLegend: CardReference | undefined) {
        this.setState({ legend: selectedLegend?.code ? selectedLegend : undefined }, this.triggerDeckUpdated);
    }

    addCardChange(selectedCards: CardData[]) {
        this.setState({ cardToAdd: selectedCards[0] });
    }

    onAddCard(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(!this.state.cardToAdd || !this.state.cardToAdd.title) {
            return;
        }

        let cardList = this.state.cardList;
        cardList += `${this.state.numberToAdd}  ${this.state.cardToAdd.title}\n`;

        const cards = this.state.drawCards.map(entry => ({ ...entry }));
        this.addCard(cards, this.state.cardToAdd, parseInt(String(this.state.numberToAdd), 10));
        this.setState({ cardList: cardList, drawCards: cards }, this.triggerDeckUpdated);
    }

    onCardListChange(event: React.ChangeEvent<HTMLTextAreaElement>) {

        let split = event.target.value.split('\n');
        let { deckName, outfit, legend } = this.state;
        const options = {
            imported: false,
            bbCode: false,
            markdown: false
        };
        if(event.target.value.startsWith('[b]')) {
            options.bbCode = true;
        }
        if(event.target.value.startsWith('# ')) {
            options.markdown = true;
        }
        const headerMark = split.findIndex(line => line.match(/^(#+\s+|(\[.+\]))?Dude/));
        if(headerMark >= 0) {
            options.imported = true;
            // Beginning of the card data found,
            // extract deck title and outfit
            const header = split.slice(0, headerMark).filter(line => line !== '');
            split = split.slice(headerMark);

            if(header.length >= 2) {
                deckName = header[0];
                if(options.bbCode) {
                    deckName = header[0].trim().match(bbHeader)?.[1] || header[0];
                }
                if(options.markdown) {
                    deckName = header[0].trim().match(/^#+\s+(.*)$/)?.[1] || header[0];
                }

                let headerMatch = header[1].trim().match(plainHeader);
                if(options.bbCode) {
                    headerMatch = header[1].trim().match(bbHeader);
                }
                if(options.markdown) {
                    headerMatch = header[1].trim().match(mdHeader);
                }
                let outfitPack: PackData | undefined;
                const newOutfit = Object.values(this.props.outfits || {}).find(outfit => {
                    outfitPack = this.props.packs?.find(pack => pack.code === outfit.pack_code);
                    return outfit.title === headerMatch?.[1]?.trim() && outfitPack?.name === headerMatch?.[2]?.trim();
                });
                if(newOutfit && headerMatch?.[1] && (!outfitPack?.isPt || this.props.user?.permissions.isContributor)) {
                    outfit = newOutfit;
                }
            }
        }

        const drawCards: EditableDeck['drawCards'] = [];
        let parsingLegend = false;

        for(const line of split) {
            if(line.trim().match(/^(#+\s+|(\[.+\]))?Legend/)) {
                parsingLegend = true;
                continue;
            }
            const { card, count, starting, pack } = this.parseCardLine(line, options);
            if(card) {
                if(pack?.isPt && !this.props.user?.permissions.isContributor) {
                    parsingLegend = false;
                } else {
                    if(parsingLegend) {
                        const newLegend = Object.values(this.props.legends || {}).find(legend => legend.title === card.title);
                        const legendPack = this.props.packs?.find(pack => pack.code === newLegend?.pack_code);
                        if(newLegend && (!legendPack?.isPt || this.props.user?.permissions.isContributor)) {
                            legend = newLegend;
                        }
                        parsingLegend = false;
                        continue;
                    }
                    this.addCard(drawCards, card, count, starting);
                }
            }
        }

        this.setState({
            cardList: event.target.value,
            deckName: deckName,
            outfit: outfit,
            legend: legend,
            drawCards: drawCards
        }, this.triggerDeckUpdated);
    }

    parseCardLine(line: string, options: ImportOptions): { count: number; starting?: number; card?: CardData; pack?: PackData } {
        const pattern = /^\*?\s?(\d+)x?\s+(.+)$/;

        const match = line.trim().match(pattern);
        if(!match) {
            return { count: 0 };
        }

        const count = parseInt(match[1]);
        let cardTitle = match[2];
        let starting = 0;
        if(cardTitle.indexOf('*') > -1) {
            starting = cardTitle.split('*').length - 1;
            cardTitle = cardTitle.replaceAll('*', '');
        }
        const { card, pack } = lookupCardByName({
            cardTitle: cardTitle,
            cards: Object.values(this.props.cards || {}),
            packs: this.props.packs || [],
            options
        });

        return { count, starting, card, pack };
    }

    addCard(list: EditableDeck['drawCards'], card: CardData, number: number, starting = 0) {
        if(!Number.isFinite(number) || number <= 0) {
            return;
        }
        const existing = list.find(entry => entry.card.code === card.code);
        if(existing) {
            existing.count += number; existing.starting = (existing.starting || 0) + starting;
        } else {
            list.push({ count: number, card, starting });
        }
    }

    cardOptionLabel(option: CardData) {
        const cardPack = this.props.packs?.find(pack => pack.code === option.pack_code);
        return `${option.title} (${cardPack?.name || option.pack_code || 'Unknown'})`;
    }

    getCardOptions(cardList: Record<string, CardData>) {
        const rules = this.props.currentRestrictedList;
        return Object.values(cardList).filter(card => {
            const pack = this.props.packs?.find(pack => pack.code === card.pack_code);
            if(pack?.isPt && !this.props.user?.permissions.isContributor) {
                return false;
            }
            const restricted = rules ? new RestrictedListRules(rules).isCardRestricted(card) : false;
            return !this.state.onlyUnrestricted || !restricted;
        });
    }

    onSaveClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.onDeckSave) {
            this.props.onDeckSave(this.getDeckFromState());
        }
    }

    onCancelClick() {
        this.props.navigate('/decks');
    }

    render() {
        if(!this.props.outfits || !this.props.legends || !this.props.cards) {
            return <div>Please wait while loading from the server...</div>;
        }

        return (
            <div>
                <ApiStatus apiState={ this.props.apiState } successMessage='Deck saved successfully.' />

                <div className='form-group'>
                    <div className='col-xs-12 deck-buttons'>
                        <span className='col-xs-2'>
                            <button type='submit' className='btn btn-primary' onClick={ this.onSaveClick.bind(this) }>Save { this.props.apiState && this.props.apiState.loading && <span className='spinner button-spinner' /> }</button>
                        </span>
                        <button type='button' className='btn btn-primary' onClick={ this.onCancelClick.bind(this) }>Cancel</button>
                    </div>
                </div>

                <div className='form-group'>
                    <RestrictedListDropdown
                        currentRestrictedList={ this.props.currentRestrictedList }
                        onChange={ (restrictedList) => this.triggerDeckUpdated(restrictedList) }
                        restrictedLists={ this.props.restrictedList }
                        setCurrentRestrictedList={ this.props.setCurrentRestrictedList }
                        user={ this.props.user } />
                </div>

                <h4>Either type the cards manually into the box below, add the cards one by one using the card box and autocomplete or for best results, copy and paste a decklist from <a href='http://dtdb.co' target='_blank'>DTDB</a> into the box below.</h4>
                <form className='form form-horizontal'>
                    <Input name='deckName' label='Deck Name' labelClass='col-sm-3' fieldClass='col-sm-9' placeholder='Deck Name'
                        type='text' onChange={ this.onChange.bind(this, 'deckName') } value={ this.state.deckName } />
                    <Select<CardReference> name='outfit' label='Outfit' labelClass='col-sm-3' fieldClass='col-sm-9' options={ this.getCardOptions(this.props.outfits) }
                        onChange={ this.onOutfitChange.bind(this) } value={ this.state.outfit ? this.state.outfit.code : undefined }
                        valueKey='code' nameKey='title' blankOption={ { title: '- Select -', code: '' } } />
                    <Select<CardReference> name='legend' label='Legend' labelClass='col-sm-3' fieldClass='col-sm-9' options={ this.getCardOptions(this.props.legends) }
                        onChange={ this.onLegendChange.bind(this) } value={ this.state.legend ? this.state.legend.code : undefined }
                        valueKey='code' nameKey='title' blankOption={ { title: '- Select -', code: '' } } />

                    <Typeahead id='deck-editor' label='Card' labelClass={ 'col-sm-3' } fieldClass='col-sm-9' labelKey={ option => this.cardOptionLabel(option) }
                        options={ this.getCardOptions(this.props.cards) } onChange={ this.addCardChange.bind(this) }/>
                    <Input name='numcards' type='text' label='Num' labelClass='col-sm-offset-3 col-sm-1' fieldClass='col-sm-2'
                        value={ this.state.numberToAdd.toString() } onChange={ this.onNumberToAddChange.bind(this) } >
                        <div className='col-sm-1 no-x-padding'>
                            <div className='btn-group'>
                                <button aria-label='Add card' className='btn btn-default' onClick={ this.onAddCard.bind(this) }>
                                    <span className='glyphicon glyphicon-menu-down'/>
                                </button>
                            </div>
                        </div>
                        <div className='checkbox col-sm-4'>
                            <label>
                                <input type='checkbox' onChange={ this.onOnlyUnrestrictedClick } checked={ this.state.onlyUnrestricted } />
                                Only Unrestricted
                            </label>
                        </div>
                    </Input>

                    <TextArea name='deck-cards' label='Cards' labelClass='col-sm-3' fieldClass='col-sm-9' rows='10' value={ this.state.cardList }
                        onChange={ this.onCardListChange.bind(this) } />

                    <div className='form-group'>
                        <div className='col-sm-offset-3 col-sm-8'>
                            <button type='submit' className='btn btn-primary' onClick={ this.onSaveClick.bind(this) }>Save { this.props.apiState && this.props.apiState.loading && <span className='spinner button-spinner' /> }</button>
                        </div>
                    </div>
                </form>
            </div>
        );
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiState: state.api.SAVE_DECK,
        cards: state.cards.cards,
        currentRestrictedList: state.cards.currentRestrictedList,
        decks: state.cards.decks,
        legends: state.cards.legends,
        outfits: state.cards.outfits,
        packs: state.cards.packs,
        restrictedList: state.cards.restrictedList,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(DeckEditor);
