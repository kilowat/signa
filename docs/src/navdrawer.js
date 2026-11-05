signa.state('useNavdrawer', ({ signal }) => {
    const isOpen = signal(false);
    return {
        isOpen,
        toggle: () => isOpen.value = !isOpen.value,
        open: () => isOpen.value = true,
        close: () => isOpen.value = false,
    };
});

signa.component('nav-drawer', ({ html, slot, $this }) => {
    const drawer = signa.state('useNavdrawer');
    $this.drawer = drawer;

    return () => html`
        <div class=${drawer.isOpen.value ? 'drawer is-open' : 'drawer'}>
            ${slot.default}
        </div>
        <div class=${drawer.isOpen.value ? 'drawer__overlay --opened' : 'drawer__overlay'}
             onclick=${drawer.close}></div>
    `;
});

signa.component('toggle-drawer', ({ html, effect, $this }) => {
    const drawer = signa.state('useNavdrawer');

    effect(() => {
        $this.addEventListener('click', drawer.toggle);
        return () => $this.removeEventListener('click', drawer.toggle);
    });

    return () => html`
        <button class=${drawer.isOpen.value ? 'burger is-open' : 'burger'} type="button">
            <span></span>
        </button>
    `;
});