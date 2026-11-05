# Signa

Lightweight wrapper around [uhtml](https://github.com/WebReflection/uhtml) and [@preact/signals-core](https://www.npmjs.com/package/@preact/signals-core). Designed for regular HTML and PHP sites — no build step required on the page itself.

**~20kb minified, ~8kb gzip.**

## How it works

The library registers a single frozen object on `window` — `signa`:

```js
signa.component(tag, setup)    // define a component (custom element)
signa.state(key, factory)      // define a state
signa.state(key)               // get a state instance
signa.router(routes, options)  // create a router
signa.location                 // reactive browser location
signa.bus                      // event bus
```

- `signa.component()` — `tag` **must contain a dash** (`my-cart`, `user-card`), as required by `customElements`
- `signa.state()` — `key` names a singleton or a composable
- factory returns an object → **singleton**
- factory returns a function → **composable**

`signa` is frozen: the set of keys never changes, and every call is a plain method call — there is no separate syntax for defining and reading, unlike the former `$$()` function.

---

## Installation

```bash
npm install
npm run build
```

Then include the bundle on your page:

```html
<script src="/dist/signa.min.js"></script>
```

TypeScript types are available at `dist/signa.d.ts`.

---

## Quick start

```html
<script src="/dist/signa.min.js"></script>

<script>
  signa.component('my-counter', ({ html, signal }) => {
    const count = signal(0)

    return () => html`
      <div>
        <p>Count: ${count.value}</p>
        <button onclick=${() => count.value++}>+</button>
      </div>
    `
  })
</script>

<my-counter></my-counter>
```

---

## Components

`signa.component('tag-name', setup)` registers a custom element. The setup function receives a context object and the states registry, and must return a render function.

```js
signa.component('user-card', ({
  html,
  signal,
  computed,
  effect,
  prop,
  slot,
  bus,
  location,
  $this
}) => {
  const name = prop('name', String, 'Anonymous')
  const score = prop('score', Number, 0)

  const open = signal(false)
  const label = computed(() => (open.value ? 'Close' : 'Open'))

  effect(() => {
    console.log('score changed:', score.value)

    return () => {
      console.log('cleanup')
    }
  })

  return () => html`
    <div>
      <h2>${name.value} — ${score.value} pts</h2>
      <button onclick=${() => (open.value = !open.value)}>
        ${label.value}
      </button>
      ${open.value
        ? html`<div>${slot.default}</div>`
        : null}
    </div>
  `
})
```

Defining the same tag twice throws an error, so registration is normally done once per page.

### Context API

| Key                           | Description                        |
| ----------------------------- | ---------------------------------- |
| `$this`                       | The HTMLElement instance           |
| `html`                        | uhtml tagged template              |
| `signal(val)`                 | Create reactive value              |
| `computed(fn)`                | Create derived value               |
| `effect(fn)`                  | Side effect, return fn for cleanup |
| `prop(name, Type?, default?)` | Reactive read-only prop            |
| `slot` / `slot('name')`       | Access slotted children            |
| `bus`                         | Event bus                          |
| `location`                    | Reactive location util             |

The second argument of `setup` is the states registry — see [State](#state).

`effect()` must be called during setup: it is bound to the component scope and stopped automatically when the element is disconnected.

### Props

Props are **read-only** inside a component.

They can be passed as HTML attributes:

```html
<user-card data-name="Alex" data-score="42"></user-card>
```

Kebab-case also works:

```html
<user-card data-first-name="Alex"></user-card>
```

Or as JavaScript properties:

```js
html`<user-card .score=${mySignal}></user-card>`
```

```js
html`
  <user-card .onSelect=${id => console.log(id)}></user-card>
`
```

The child reads them the same way:

```js
const short = prop('short')
const score = prop('score', Number, 0)
const onSelect = prop('onSelect')

// onSelect is a function, not a signal
onSelect(item.id)
```

If no type is given, the type is detected from the passed value, the attribute contents or the default value: obviously numeric strings become `Number`, `"true"` / `"false"` become `Boolean`, JSON objects and arrays are parsed, everything else stays a string.

Attribute changes are observed: updating `data-score` on a mounted element updates the prop.

### Slots

```html
<user-card data-name="Alex">
  <div data-slot="footer">Footer content</div>
  <p>Default slot content</p>
</user-card>
```

```js
signa.component('user-card', ({ html, slot }) => {
  return () => html`
    <div>
      ${slot.default}
      <footer>${slot('footer')}</footer>
    </div>
  `
})
```

Slots are collected on the first render, before the template replaces the element's children.

---

## State

`signa.state(key, factory)` registers state.

The factory receives:

```js
{ signal, computed, effect, html, state }
```

and the states registry as a second argument. Everything created inside the factory lives in its own scope, which is created together with the singleton and lives as long as the page.

### Return an object → singleton

```js
signa.state('cartState', ({ signal, computed }) => {
  const items = signal([])

  const total = computed(() =>
    items.value.reduce((sum, item) => sum + item.price, 0)
  )

  return { items, total }
})
```

### Return a function → composable

```js
signa.state('useCounter', ({ signal }) => start => {
  const count = signal(start)

  return {
    count,
    inc: () => count.value++
  }
})
```

### Get instance anywhere with `signa.state(key)`

```js
const cart = signa.state('cartState')
```

Inside a component or another state the same is available as destructuring of the second argument:

```js
signa.component('my-cart', ({ html }, { cartState, useCounter }) => {
  const counter = useCounter(10)

  return () => html`
    <p>Total: ${cartState.total.value}</p>
    <p>Count: ${counter.count.value}</p>
  `
})
```

State can also be initialized directly from PHP:

```html
<script>
  signa.state('cartState').items.value = <?= json_encode($cart['items']) ?>
</script>
```

### Composable

```js
const counter = signa.state('useCounter')(10)

counter.inc()
```

### State can use other state

```js
signa.state('orderState', ({ signal, state }) => {
  const submitted = signal(false)

  return {
    submitted,
    submit() {
      const cart = state('cartState')

      if (!cart.items.value.length) return

      submitted.value = true
    }
  }
})
```

Unknown keys, duplicate registrations and circular dependencies throw a descriptive error.

---

## PHP integration

State can be seeded from the server by writing to it after the bundle loads.

`signa.state(key)` resolves the state instance on first call, so it can be initialized before any component mounts:

```html
<script src="/dist/signa.min.js"></script>

<script>
  signa.state('cartState').items.value = <?= json_encode($cart['items']) ?>
  signa.state('userState').profile.value = <?= json_encode($user) ?>
</script>

<my-cart></my-cart>
```

Or define state directly on the page before the components mount:

```html
<script>
  signa.state('pageState', ({ signal }) => {
    const filters = signal(<?= json_encode($filters) ?>)

    return { filters }
  })
</script>
```

---

## Event bus

`signa.bus.on()` returns an unsubscribe function.

Use it inside `effect()` for automatic cleanup:

```js
signa.component('my-widget', ({ html, bus, effect, signal }) => {
  const message = signal('')

  effect(() => {
    const off = bus.on('chat:message', payload => {
      message.value = payload.text
    })

    return off
  })

  return () => html`<div>${message.value}</div>`
})
```

Emit from anywhere:

```js
signa.component('send-btn', ({ html, bus }) => {
  return () => html`
    <button onclick=${() => bus.emit('chat:message', { text: 'Hello' })}>
      Send
    </button>
  `
})
```

`bus` is also available on the context of every component, and as `signa.bus` outside of them.

The bus remembers the last payload of each event: a handler subscribed after `emit()` is called immediately with that payload and receives a no-op unsubscribe function.

---

# Router

`signa.router(routes, options)` creates a reactive router.

The router supports:

- hash mode
- history mode
- named routes
- route parameters
- programmatic navigation
- browser Back / Forward
- native `history.pushState()`
- native `history.replaceState()`
- native `hashchange`

The router does **not** depend on `signa.location`.

### Define a router

```js
signa.state('router', ({ html }) => {
  return signa.router(
    [
      {
        name: 'home',
        path: '/',
        render: () => html`<h1>Home</h1>`
      },
      {
        name: 'user',
        path: '/users/:id',
        render: ({ id }) => html`<h1>User ${id}</h1>`
      },
      {
        name: '404',
        path: '*',
        render: () => html`<h1>Not found</h1>`
      }
    ],
    { mode: 'hash' }
  )
})
```

Available modes:

```js
{ mode: 'hash' }
```

or:

```js
{ mode: 'history' }
```

Hash mode is the default.

### Use the router

```js
signa.component('app-root', ({ html }, { router }) => {
  return () => html`
    <nav>
      <a href=${router.route('home')}>Home</a>
      <a href=${router.route('user', { id: 1 })}>User 1</a>
    </nav>

    <main>${router.view()}</main>
  `
})
```

### Named routes

Generate a URL without navigating:

```js
router.route('user', { id: 42 })
```

For hash mode this returns:

```text
#/users/42
```

For history mode:

```text
/users/42
```

### Programmatic navigation

Navigate to a named route:

```js
signa.state('router').go('user', { id: 42 })
```

Or navigate directly to a path:

```js
signa.state('router').go('/users/42')
```

### Reactive current route

The current route is available through `router.current`:

```js
const router = signa.state('router')

console.log(router.current.value)
```

Example:

```js
{
  path: '/users/42',
  route: {
    name: 'user',
    path: '/users/:id'
  },
  params: {
    id: '42'
  }
}
```

Because `current` is a Signal, components automatically update when the URL changes.

### Native URL changes

The router watches the browser URL directly.

For example:

```js
history.pushState(null, '', '/users/42')
```

The router automatically updates:

```js
router.current.value
```

The same applies to:

```js
history.replaceState(null, '', '/users/42')
```

Browser navigation is also detected:

```js
history.back()
history.forward()
```

In hash mode, changing the hash is detected as well:

```js
window.location.hash = '/users/42'
```

This means the router can work together with other code that changes the URL without requiring `signa.location`.

---

# Location

`signa.location` is a reactive wrapper around the browser's native URL.

It is useful when you need to work with the current URL, pathname and query parameters independently of routing.

The location API does **not** depend on the router.

You can use `signa.location` with or without `signa.router`. Inside a component the same object is available as `location` on the context.

## Current URL

Get the complete current URL:

```js
signa.location.url()
```

Example:

```text
/catalog?page=2&sort=price
```

Get the current pathname:

```js
signa.location.path()
```

Example:

```text
/catalog
```

Get the current query parameters:

```js
signa.location.query.value
```

Example:

```js
{
  page: '2',
  sort: 'price'
}
```

## Read query parameters

Get a single parameter:

```js
signa.location.get('page')
```

Get all parameters:

```js
signa.location.getAll()
```

Example:

```js
{
  page: '2',
  sort: 'price'
}
```

Arrays are supported with the `[]` suffix: `?tag[]=a&tag[]=b` is read as `{ tag: ['a', 'b'] }`.

## Set query parameters

Set one parameter:

```js
signa.location.set('page', 2)
```

Or several parameters:

```js
signa.location.set({
  page: 2,
  sort: 'price'
})
```

The resulting URL:

```text
/catalog?page=2&sort=price
```

`null` removes a parameter:

```js
signa.location.set({
  page: null,
  sort: 'price'
})
```

Result:

```text
/catalog?sort=price
```

The current path is preserved.

## Replace the current path

```js
signa.location.path('/catalog')
```

The existing query parameters are preserved.

For example, if the current URL is:

```text
/shop?page=2
```

then:

```js
signa.location.path('/catalog')
```

produces:

```text
/catalog?page=2
```

## Replace the complete URL

```js
signa.location.url('/catalog?page=2&sort=price')
```

This changes the browser URL without reloading the page.

## Reactive location

`signa.location.current` is a Signal.

```js
signa.component('catalog-page', ({ html, location }) => {
  return () => html`
    <div>
      Path: ${location.current.value.path}
      Page: ${location.current.value.query.page}
    </div>
  `
})
```

The location state contains:

```js
{ url, path, hash, query }
```

The query is also available separately:

```js
signa.location.query
```

## Browser navigation

For normal browser navigation with a page reload:

```js
signa.location.go('/login')
```

This is equivalent to navigating the browser to the specified URL.

Browser history:

```js
signa.location.back()
```

```js
signa.location.forward()
```

## Replace history entry

Use `replace()` when the current browser history entry should be replaced instead of creating a new one:

```js
signa.location.replace('/catalog?page=1')
```

`push()` does the opposite — it changes the URL and adds a history entry.

## Location and Router together

`signa.location` and `signa.router` solve different problems.

Use **Router** for application routes:

```js
router.go('user', { id: 42 })
```

Use **Location** for URL state such as filters, sorting and pagination:

```js
signa.location.set({
  page: 2,
  sort: 'price'
})
```

They can be used together:

```js
signa.state('catalogState', ({ signal }) => {
  const page = signal(Number(signa.location.get('page') || 1))

  return { page }
})
```

The router and location are independent, but both react to native browser URL changes.

---

## File structure

```text
src/
  index.js       entry — builds the frozen signa API, mounts it on window
  component.js   custom element factory
  state.js       state registry and resolver
  scope.js       lifecycle scopes and effects
  bus.js         event bus
  router.js      reactive router
  location.js    reactive browser location
  signa.d.ts     TypeScript declarations

build.js
```

---

## Browser support

All modern browsers with Web Components support:

- Chrome
- Firefox
- Safari
- Edge

---

## License

MIT
