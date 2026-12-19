import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import moment from 'moment';

import Form from '../Components/Form/Form';
import TextArea from '../Components/Form/TextArea';
import Panel from '../Components/Site/Panel';
import ApiStatus from '../Components/Site/ApiStatus';
import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { newsText: string; currentRequest: string; successMessage?: string; editText?: string; editItemId?: string };
class NewsAdmin extends TimedComponent<Props, State> {
    static displayName = 'NewsAdmin';
    constructor(props: Props) {
        super(props);

        this.state = {
            newsText: '',
            currentRequest: 'REQUEST_NEWS'
        };

        this.onAddNewsClick = this.onAddNewsClick.bind(this);
        this.onSaveClick = this.onSaveClick.bind(this);
    }

    componentDidMount() {
        this.props.clearNewsStatus();
        this.props.loadNews({ limit: 5, forceLoad: true });
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        let clearStatus = false;
        if(props.newsAdded && !previous.newsAdded) {
            clearStatus = true;
            this.setState({ successMessage: 'News item added successfully.' });
        }

        if(props.newsDeleted && !previous.newsDeleted) {
            clearStatus = true;
            this.setState({ successMessage: 'News item deleted successfully.' });
        }

        if(props.newsSaved && !previous.newsSaved) {
            clearStatus = true;
            this.setState({ successMessage: 'News item saved successfully.' });
        }

        if(clearStatus) {
            this.later(() => {
                this.props.clearNewsStatus();
                this.setState({ successMessage: undefined });
            }, 5000);
        }
    }

    onNewsTextChange(event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
        this.setState({ newsText: event.target.value });
    }

    onEditTextChange(event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
        this.setState({ editText: event.target.value });
    }

    onAddNewsClick(state: import('../Components/Form/values').FormValues['newsAdmin']) {
        this.setState({ currentRequest: 'ADD_NEWS' });
        this.props.addNews(state.newsText);
    }

    onDeleteClick(id?: string) {
        this.setState({ currentRequest: 'DELETE_NEWS' });
        if(id) {
            this.props.deleteNews(id);
        }
    }

    onEditClick(item: import('../contracts/data').NewsItem) {
        this.setState({ editItemId: item._id, editText: item.text });
    }

    onSaveClick() {
        if(this.state.editItemId && this.state.editText !== undefined) {
            this.props.saveNews(this.state.editItemId, this.state.editText);
        }
        this.setState({ currentRequest: 'SAVE_NEWS', editItemId: undefined, editText: undefined });
    }

    render() {
        if(this.props.apiState && this.props.apiState.loading) {
            return <div>Loading news, please wait...</div>;
        }

        let statusBar;

        switch(this.state.currentRequest) {
            case 'REQUEST_NEWS':
                statusBar = <ApiStatus apiState={ this.props.apiState } successMessage={ this.state.successMessage } />;
                break;
            case 'ADD_NEWS':
                statusBar = <ApiStatus apiState={ this.props.apiAddState } successMessage={ this.state.successMessage } />;
                break;
            case 'DELETE_NEWS':
                statusBar = <ApiStatus apiState={ this.props.apiDeleteState } successMessage={ this.state.successMessage } />;
                break;
            case 'SAVE_NEWS':
                statusBar = <ApiStatus apiState={ this.props.apiSaveState } successMessage={ this.state.successMessage } />;
                break;
        }

        const renderedNews = this.props.news.map(newsItem => {
            return (<tr key={ newsItem._id }>
                <td>{ moment(newsItem.datePublished).format('YYYY-MM-DD') }</td>
                <td>{ newsItem.poster }</td>
                <td>
                    { this.state.editItemId === newsItem._id ?
                        <TextArea name='newsEditText' value={ this.state.editText } onChange={ this.onEditTextChange.bind(this) } rows='4' /> :
                        newsItem.text }
                </td>
                <td>
                    <div className='btn-group'>
                        { this.state.editItemId === newsItem._id ?
                            <button type='button' className='btn btn-primary' onClick={ this.onSaveClick }>Save</button> :
                            <button type='button' className='btn btn-primary' onClick={ this.onEditClick.bind(this, newsItem) }>Edit</button>
                        }
                        <button type='button' className='btn btn-danger' onClick={ this.onDeleteClick.bind(this, newsItem._id) }>Delete { this.props.apiDeleteState &&
                            this.props.apiDeleteState.loading && <span className='spinner button-spinner' /> }</button>
                    </div>
                </td>
            </tr>);
        });

        return (
            <div className='col-xs-12'>
                { statusBar }
                <Panel title='News administration'>
                    <table className='table table-striped'>
                        <thead>
                            <tr>
                                <th className='col-sm-1'>Date</th>
                                <th className='col-sm-1'>Poster</th>
                                <th className='col-sm-8'>Text</th>
                                <th className='col-sm-2'>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            { renderedNews }
                        </tbody>
                    </table>
                </Panel>
                <Panel title='Add new news item'>
                    <Form name='newsAdmin' apiLoading={ this.props.apiAddState && this.props.apiAddState.loading } buttonClass='col-sm-offset-2 col-sm-4' buttonText='Add' onSubmit={ this.onAddNewsClick } />
                </Panel>
            </div>);

    }
}

function mapStateToProps(state: RootState) {
    return {
        apiAddState: state.api.ADD_NEWS,
        apiDeleteState: state.api.DELETE_NEWS,
        apiSaveState: state.api.SAVE_NEWS,
        apiState: state.api.REQUEST_NEWS,
        news: state.news.news,
        newsAdded: state.news.newsAdded,
        newsDeleted: state.news.newsDeleted,
        newsSaved: state.news.newsSaved
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(NewsAdmin);
