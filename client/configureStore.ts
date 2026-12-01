import configureDevelopment from './configureStore.dev';
import configureProduction from './configureStore.prod';

// Webpack replaces this expression for each build.
declare const process: { env: { NODE_ENV?: string } };
const configureStore = process.env.NODE_ENV === 'production' ? configureProduction : configureDevelopment;
export default configureStore;
