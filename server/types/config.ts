// Every setting can be absent. ConfigService intentionally warns and returns
// undefined instead of switching to node-config's throwing get() API.
export interface ApplicationConfig {
    env?: string;
    dbPath?: string;
    secret?: string;
    hmacSecret?: string;
    requireActivation?: boolean;
    appName?: string;
    port?: number | string;
    mqHost?: string;
    mqPort?: number | string;
    minLobbyChatTime?: number;
    nodeIdentity?: string;
    host?: string;
    socketioPort?: number | string;
    workerTimeout?: number;
    maxGames?: number;
    keyPath?: string;
    certPath?: string;
    sentryDsn?: string;
    emailKey?: string;
    emailBlockKey?: string;
    captchaKey?: string;
    discordServer?: string;
    discordChannel?: string;
}
