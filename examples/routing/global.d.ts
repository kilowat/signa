/**
 * Типы конкретного примера.
 *
 * Глобальные объявления (Signal, signa, ComponentContext, Bus, Router, …)
 * приходят из ../../dist/signa.d.ts — он подключён в jsconfig.json.
 */

declare global {
    interface User {
        name: string;
        age: number;
    }

    interface Product {
        id: string;
        title: string;
    }

    interface Order {
        id: string;
        userId: string;
    }

    /**
     * Реестр состояний: после такого объявления signa.state('router')
     * и второй аргумент setup ({ router }) типизированы как Router.
     */
    interface SigRegistry {
        router: Router;
    }
}

export { };
