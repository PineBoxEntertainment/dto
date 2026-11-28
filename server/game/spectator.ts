import type {UserDetails, UserRole} from '../types/user.js';
import type {PromptButton} from './types/prompts.js';

class Spectator<User extends {username: string; role?: UserRole} = UserDetails> {
    declare left?: boolean;
    declare disconnected?: boolean;
    declare disconnectedAt?: Date;
    declare lobbyId?: string | number;
    declare connectionSucceeded?: boolean;
    declare socket?: import('../socket.js');
    user: User;
    name: string;
    id: string | number;
    buttons: PromptButton[];
    menuTitle: string;
    declare role?: UserRole;
    constructor(id: string | number, user: User) {
        this.user = user;
        this.name = this.user.username;
        this.id = id;

        this.buttons = [];
        this.menuTitle = 'Spectator mode';
    }

    getCardSelectionState(_card?: unknown) {
        return {};
    }

    isSpectator() {
        return true;
    }

    isAutomaton() {
        return false;
    }
    
    equals(spectator: {id?: string | number} | null | undefined) {
        return spectator && this.id === spectator.id;
    }
}

export = Spectator;
