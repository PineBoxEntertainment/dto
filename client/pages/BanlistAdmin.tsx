import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import moment from 'moment';

import Form from '../Components/Form/Form';
import Panel from '../Components/Site/Panel';
import ApiStatus from '../Components/Site/ApiStatus';
import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { ip: string; currentRequest: string; successMessage?: string };
class BanlistAdmin extends TimedComponent<Props, State> {
    static displayName = 'BanlistAdmin';
    constructor(props: Props) {
        super(props);

        this.state = {
            ip: '',
            currentRequest: 'REQUEST_BANLIST'
        };

        this.onAddBanlistClick = this.onAddBanlistClick.bind(this);
    }

    componentDidMount() {
        this.props.clearbanlistStatus();
        this.props.loadBanlist();
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        let clearStatus = false;
        if(props.banlistAdded && !previous.banlistAdded) {
            clearStatus = true;
            this.setState({ successMessage: 'Banlist item added successfully.' });
        }

        if(props.banlistDeleted && !previous.banlistDeleted) {
            clearStatus = true;
            this.setState({ successMessage: 'Banlist item deleted successfully.' });
        }

        if(clearStatus) {
            this.later(() => {
                this.props.clearbanlistStatus();
                this.setState({ successMessage: undefined });
            }, 5000);
        }
    }

    onIpTextChange(event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
        this.setState({ ip: event.target.value });
    }

    onAddBanlistClick(state: import('../Components/Form/values').FormValues['banlistAdmin']) {
        this.setState({ currentRequest: 'ADD_BANLIST' });
        this.props.addBanlist(state.ip);
    }

    onDeleteClick(id?: string) {
        this.setState({ currentRequest: 'DELETE_BANLIST' });
        if(id) {
            this.props.deleteBanlist(id);
        }
    }

    render() {
        if(this.props.apiState && this.props.apiState.loading) {
            return <div>Loading banlist, please wait...</div>;
        }

        let statusBar;

        switch(this.state.currentRequest) {
            case 'REQUEST_BANLIST':
                statusBar = <ApiStatus apiState={ this.props.apiState } successMessage={ this.state.successMessage } />;
                break;
            case 'ADD_BANLIST':
                statusBar = <ApiStatus apiState={ this.props.apiAddState } successMessage={ this.state.successMessage } />;
                break;
            case 'DELETE_BANLIST':
                statusBar = <ApiStatus apiState={ this.props.apiDeleteState } successMessage={ this.state.successMessage } />;
                break;
        }

        const renderedBanlist = this.props.banlist.map(entry => {
            return (<tr key={ entry._id }>
                <td>{ entry.ip }</td>
                <td>{ moment(entry.added).format('YYYY-MM-DD') }</td>
                <td>{ entry.user }</td>
                <td>
                    <button type='button' className='btn btn-danger' onClick={ this.onDeleteClick.bind(this, entry._id) }>Delete { this.props.apiDeleteState &&
                        this.props.apiDeleteState.loading && <span className='spinner button-spinner' /> }</button>
                </td>
            </tr>);
        });

        return (
            <div className='col-xs-12'>
                { statusBar }
                <Panel title='Banlist administration'>
                    <table className='table table-striped'>
                        <thead>
                            <tr>
                                <th className='col-sm-2'>Ip</th>
                                <th className='col-sm-2'>Added</th>
                                <th className='col-sm-3'>Added By</th>
                                <th className='col-sm-2'>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            { renderedBanlist }
                        </tbody>
                    </table>
                </Panel>
                <Panel title='Add new ip'>
                    <Form name='banlistAdmin' apiLoading={ this.props.apiAddState && this.props.apiAddState.loading } buttonClass='col-sm-offset-2 col-sm-4' buttonText='Add' onSubmit={ this.onAddBanlistClick } />
                </Panel>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiAddState: state.api.ADD_BANLIST,
        apiDeleteState: state.api.DELETE_BANLIST,
        apiState: state.api.REQUEST_BANLIST,
        banlistAdded: state.admin.banlistAdded,
        banlistDeleted: state.admin.banlistDeleted,
        banlist: state.admin.banlist
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(BanlistAdmin);
