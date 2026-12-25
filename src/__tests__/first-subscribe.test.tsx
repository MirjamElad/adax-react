// With the real adax-core: what happens between the first render and the subscription.
import * as React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { useSync, trigger } from '../index';

// Effects run in sibling order, so this writes after its later siblings have
// rendered and before they have subscribed.
const WriteOnMount = ({ write }: { write: (x: null) => void }) => {
  React.useEffect(() => { trigger(write, null); }, []);
  return null;
};

const Show = ({ query }: { query: (x: any) => any }) => {
  const value = useSync(query);
  return <span data-testid="value">{JSON.stringify(value)}</span>;
};

const mountWithWrite = (write: (x: null) => void, query: (x: any) => any) =>
  render(<><WriteOnMount write={write} /><Show query={query} /></>);

describe('a change made before the component subscribed', () => {
  it('is shown when the query builds a new result', () => {
    const store = { count: 0 };
    const increment = (_: null) => { store.count++; };
    mountWithWrite(increment, (_: null) => ({ count: store.count }));
    expect(screen.getByTestId('value').textContent).toBe('{"count":1}');
  });

  it('is shown when the query returns a plain value', () => {
    const store = { count: 0 };
    const increment = (_: null) => { store.count++; };
    mountWithWrite(increment, (_: null) => store.count);
    expect(screen.getByTestId('value').textContent).toBe('1');
  });

  it('is shown when the query returns the stored object, changed in place', () => {
    const store = { item: { count: 0 } };
    const increment = (_: null) => { store.item.count++; };
    mountWithWrite(increment, (_: null) => store.item);
    expect(screen.getByTestId('value').textContent).toBe('{"count":1}');
  });
});
