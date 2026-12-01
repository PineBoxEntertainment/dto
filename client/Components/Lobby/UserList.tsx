interface Props { users?: import('../../contracts/data').UserSummary[] }
type State = object;
import * as React from 'react';

import Avatar from '../Site/Avatar';

class UserList extends React.Component<Props, State> {
    render() {
        if(!this.props.users) {
            return <div>Userlist loading...</div>;
        }

        const userList = this.props.users.map(user => {
            return (
                <div className='user-row' key={ user.name }>
                    <Avatar username={ user.name } />
                    <span>{ user.name }</span>
                </div>
            );
        });

        return (<div className='userlist'>Online Users
            { userList }
        </div>);
    }
}

export default UserList;
