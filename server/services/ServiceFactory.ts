import type { IMonkManager } from 'monk';
import MessageService = require('./MessageService.js');
import ConfigService = require('./ConfigService.js');
import UserService = require('./UserService.js');
import BanlistService = require('./BanlistService.js');
import EventService = require('./EventService.js');

const services: {
    messageService?: MessageService;
    configService?: ConfigService;
    userService?: UserService;
    banlistService?: BanlistService;
    eventService?: EventService;
} = {};

const ServiceFactory = {
    messageService: (db: IMonkManager) => {
        if(!services.messageService) {
            services.messageService = new MessageService(db);
        }

        return services.messageService;
    },
    configService: () => {
        if(!services.configService) {
            services.configService = new ConfigService();
        }

        return services.configService;
    },
    userService: (db: IMonkManager, configService: ConfigService) => {
        if(!services.userService) {
            services.userService = new UserService(db, configService);
        }

        return services.userService;
    },
    banlistService: (db: IMonkManager) => {
        if(!services.banlistService) {
            services.banlistService = new BanlistService(db);
        }

        return services.banlistService;
    },
    eventService: (db: IMonkManager) => {
        if(!services.eventService) {
            services.eventService = new EventService(db);
        }

        return services.eventService;
    }
};

export = ServiceFactory;
