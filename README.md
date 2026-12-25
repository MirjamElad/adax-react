# adax-react

The React adapter for [adax-core](https://github.com/MirjamElad/adax-core): a `useSync` hook that keeps a component showing the current result of a query.

It works with React on the web and with React Native (React 16.8 or later, tested on the web with 18.3 and 19.3) with adax-core 0.3.5 or later (earlier versions can leave stale data on screen).

## Install

```sh
npm install adax-react adax-core react react-dom   # web
npm install adax-react adax-core                   # React Native
```

`react-dom` is not needed by the library itself. For what has been checked with React Native, see [React Native](#react-native).

## Example

```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { useSync, trigger } from 'adax-react';

const store = { votes: 0 };

// A query reads the store, a mutator changes it.
const getVotes = () => store.votes;
const vote = (_: null) => { store.votes++; };

const Votes = () => {
  const votes = useSync(getVotes);
  return <button onClick={() => trigger(vote, null)}>Votes: {votes}</button>;
};

createRoot(document.getElementById('root')!).render(<Votes />);
```

`trigger` runs the mutator, then updates the components whose query result changed. Define queries and mutators outside components: they are recognised by identity. A query defined inside a component subscribes again on every render, and if it returns an object the component renders endlessly.

In React Native the hook is used in the same way:

```tsx
import React from 'react';
import { Pressable, Text } from 'react-native';
import { useSync, trigger } from 'adax-react';

const Votes = () => {
  const votes = useSync(getVotes);
  return <Pressable onPress={() => trigger(vote, null)}><Text>Votes: {votes}</Text></Pressable>;
};
```

## React Native

Tested with React Native 0.87.1 (React 19.2.3) and adax-core 0.3.5, in Node only:

- Jest with React Native's preset runs the packed package with the real adax-core, with `WeakRef` and `FinalizationRegistry` removed;
- Metro bundles the packed package for iOS and Android;
- TypeScript resolves its types in a React Native configuration.

It has **not** been run on a device or an emulator, and Jest does not use the Hermes engine that React Native apps run on. Other React Native versions have not been tested.

## API

`useSync(query, params?, options?)` returns the result of `query(params)`. The query runs again, and the component subscribes again, when `query` or `params` change.

Options, in addition to those of adax-core's `subscribe`:

- `skipInitialQuerying`: do not run the query until a mutator is triggered. The result is `undefined` until then.
- `dependencyArray`: decides when to subscribe again. Provide it when a parameter is not a plain string, number or boolean.

`trigger`, `addRule` and `removeRule` are re-exported from adax-core. `addRule` tells which queries a mutator affects, so that the others are not run again.

A query runs twice when a component appears: once to render, and once when it subscribes, so that a change made in between is not missed.

A larger example: [Adax-React-TW-Exp_0](https://github.com/MirjamElad/Adax-React-TW-Exp_0).

## Development

```sh
npm ci
npm test
npm run build
npm run test:dist   # checks the built package
npm run test:native # React Native checks, after npm ci
```

`test:native` has its own dependencies and lockfile in `test-native/`, which it installs itself. It needs Node 22.13 or later.
