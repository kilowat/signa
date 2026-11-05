/**
 * Типы конкретного примера.
 *
 * Глобальные объявления (Signal, signa, ComponentContext, Bus, Router, …)
 * приходят из ../../dist/signa.d.ts — он подключён в jsconfig.json.
 */

declare global {
    interface TodoItem {
        id: number;
        name: string;
        status: boolean;
    }

    /**
     * Реестр состояний расширяется через declaration merging.
     * Пустой интерфейс объявлен в signa.d.ts; раскомментируйте блок,
     * когда объявите соответствующий стейт через signa.state().
     */
    // interface SigRegistry {
    //     todoState: {
    //         items: Signal<TodoItem[]>;
    //         filter: Signal<boolean | null>;
    //     };
    // }
}

export { };
