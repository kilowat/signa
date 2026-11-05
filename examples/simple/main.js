signa.state('counterStore', (ctx) => {
    console.log(ctx);
    const count = ctx.signal(0);
    const inc = () => count.value++;
    return {
        count,
        inc,
    }
})

//composable
signa.state('useCounter', ({ signal }) =>
    (value) => {
        const count = signal(value);
        const inc = () => count.value++;
        return {
            count,
            inc,
        }
    }
)

signa.state('useTimer', ({ signal, effect }) =>
    interval => {
        const seconds = signal(0);

        effect(() => {
            const timer = setInterval(() => {
                seconds.value++;
                console.log('timer ' + seconds.value)
            }, interval);

            return () => {
                clearInterval(timer);
            };
        });

        return {
            seconds,
        };
    }
);

signa.component('timer-component', ({ signal, html }, {
    useCounter,
    useTimer,
    counterStore,
}) => {
    const counterState = useCounter(10);
    const timer = useTimer(1000);

    const count = signal(0);

    return () => html`
        <div>
            Local: ${count.value}
        </div>

        <div>
            Store: ${counterStore.count.value}

            <button
                onclick=${() =>
            counterStore.inc()}
            >
                Increment store
            </button>
        </div>

        <div>
            Counter:
            ${counterState.count.value}

            <button
                onclick=${() =>
            counterState.inc()}
            >
                Increment counter
            </button>
        </div>

        <div>
            Timer:
            ${timer.seconds.value}
        </div>

        <button
            onclick=${() => count.value++}
        >
            Increment local
        </button>
    `;
});

signa.component('counter-component', (ctx, { useCounter, counterStore }) => {
    const {
        $this,
        signal,
        effect,
        computed,
        html,
        prop,
        slot,
        bus,
        location,
    } = ctx;

    const header = slot('header');
    const footer = slot('footer');

    //Current created root dom element
    console.log($this)

    // Props: name, type, default
    const countProp = prop('count', Number, 0);
    const boolProp = prop('boolValue', Boolean, false);
    const arrayProp = prop('arrayValue', Array, []);
    const objectProp = prop('objectProp', Object, {});

    const counterState = useCounter(10);

    const count = signal(countProp.value);
    const title = signal('My title');
    bus.on('test', () => console.log('test'))
    effect(() => {

        console.log('mount');
        return () => console.log('unmount');
    })

    return () => html`
        <div>
            <div>Modify: ${header}</div>
            <div>${slot.default}</div>
            <div>${footer}</div>
        </div>
        <div>
            <div>bool prop: ${boolProp.value}</div>
            <div>array prop: ${JSON.stringify(arrayProp.value)}</div>
            <div>object prop: ${JSON.stringify(objectProp.value)}</div>
        </div>
        <div>
            CountProp: ${countProp.value}
        </div>
        <div>Local counter: ${count.value}</div>
        <div>
            CountStore: ${counterStore.count.value}
            <button onclick=${() => counterStore.inc()}>Increment store</button>
            <button onclick=${() => count.value++}>Increment local count</button>
        </div>
        <div>
            CounterState: ${counterState.count.value}
            <button onclick=${() => counterState.inc()}>Increment counter state</button>
        </div>
    `;
});

signa.component('parent-component', ({ signal, html, bus }) => {
    const count = signal(10);
    bus.emit('test');
    return () => html`
        <div>
            <div>Parent: ${count.value}</div>
            <button onclick=${() => count.value++}>+</button>
            <child-component .count=${count}  .myClick=${() => count.value++}></child-component>
        </div>
    `;
});

signa.component('child-component', ({ prop, html, signal }) => {
    const propCount = prop('count', Number, 0);
    const count = signal(propCount.value);
    const myClick = prop('myClick', Function);

    return () => html`
    <div>
    propCount: ${propCount.value}
    </div>
        <div>
          <button onclick=${myClick}>Change</button>
        </div>
        <div>
            Local count: ${count.value} <button onclick=${() => count.value++}>Change</button>
     </div>
    `
});

signa.component('location-test', ({ html, location, computed }) => {

    const query = computed(() => JSON.stringify(location.current.value.query));

    return () => html`
        <div>
            Path:
            ${location.current.value.path}

            Page:
            ${query}
        </div>
    `
})
