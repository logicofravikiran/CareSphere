// Chooses the data provider ONCE, from configuration. Nothing above this layer
// (domain services, hooks, components) knows whether it talks to LocalStorage or an API.
import { DATA_MODE } from './config';
import { localProvider } from './local/localProvider';
import { apiProvider } from './api/apiProvider';

export const provider = DATA_MODE === 'api' ? apiProvider : localProvider;
export { DATA_MODE };
