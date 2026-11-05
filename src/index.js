import { defComponent } from './component.js';

import {
    defState,
    resolveState,
} from './state.js';

import { createRouter } from './router.js';
import { location } from './location.js';
import { bus } from './bus.js';

function createAPI() {
    const Signa = {
        component(id, factory) {
            return defComponent(id, factory);
        },

        state(id, factory) {
            if (factory !== undefined) {
                return defState(id, factory);
            }

            return resolveState(id);
        },

        router: createRouter,
        location,
        bus,
    };

    return Object.freeze(Signa);
}

export const signa = createAPI();

window.signa = signa;