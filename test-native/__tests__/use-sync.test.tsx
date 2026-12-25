// The packed adax-react with the real adax-core, in Jest with React Native's preset.
import * as React from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { kernelStore } from 'adax-core';
import { useSync, trigger, addRule, removeRule, type QueryOptions } from 'adax-react';

// How many components are subscribed to a query.
const subscribers = (query: (x: any) => any) => kernelStore.queries.get(query)?.size ?? 0;

const text = (id: string) => screen.getByTestId(id).props.children;

// A store with one query, one mutator and a component that shows a value.
const setup = () => {
  const store: Record<string, number> = { a: 1, b: 10 };
  const read = jest.fn(({ key }: { key: string }) => store[key]);
  const add = (key: string) => { store[key]++; };
  const renders = jest.fn();
  const Show = ({ name = 'a', options }: { name?: string, options?: QueryOptions }) => {
    const value = useSync(read, { key: name }, options);
    renders(name, value);
    return (
      <Pressable testID={`add-${name}`} onPress={() => trigger(add, name)}>
        <Text testID={name}>{value === undefined ? 'none' : value}</Text>
      </Pressable>
    );
  };
  return { store, read, add, renders, Show };
};

it('runs without WeakRef and FinalizationRegistry', () => {
  expect(typeof WeakRef).toBe('undefined');
  expect(typeof FinalizationRegistry).toBe('undefined');
});

it('shows the query result when the component appears', async () => {
  const { read, Show } = setup();
  await render(<Show />);
  expect(text('a')).toBe(1);
  expect(subscribers(read)).toBe(1);
});

it('updates only the components whose result changed', async () => {
  const { renders, Show } = setup();
  await render(<><Show name="a" /><Show name="b" /></>);
  renders.mockClear();
  await fireEvent.press(screen.getByTestId('add-a'));
  expect(text('a')).toBe(2);
  expect(text('b')).toBe(10);
  expect(renders.mock.calls).toEqual([['a', 2]]);
});

it('shows the new result when the parameters change', async () => {
  const { read, add, Show } = setup();
  const { rerender } = await render(<Show name="a" />);
  await rerender(<Show name="b" />);
  expect(text('b')).toBe(10);
  expect(subscribers(read)).toBe(1);
  await act(() => { trigger(add, 'b'); });
  expect(text('b')).toBe(11);
});

it('unsubscribes a removed component and does not update it', async () => {
  const { read, add, renders, Show } = setup();
  const List = ({ both }: { both: boolean }) => (
    <><Show name="a" />{both ? <Show name="b" /> : null}</>
  );
  const { rerender, unmount } = await render(<List both />);
  expect(subscribers(read)).toBe(2);
  await rerender(<List both={false} />);
  expect(subscribers(read)).toBe(1);
  read.mockClear();
  renders.mockClear();
  await act(() => { trigger(add, 'b'); });
  expect(read.mock.calls).toEqual([[{ key: 'a' }]]);
  expect(renders).not.toHaveBeenCalled();
  await unmount();
  expect(subscribers(read)).toBe(0);
  read.mockClear();
  await act(() => { trigger(add, 'a'); });
  expect(read).not.toHaveBeenCalled();
});

it.each(['skipInitialQuerying', 'skipInitalQuerying'])('with %s, waits for a mutator', async (option) => {
  const { read, add, Show } = setup();
  await render(<Show options={{ [option]: true }} />);
  expect(read).not.toHaveBeenCalled();
  expect(text('a')).toBe('none');
  await act(() => { trigger(add, 'a'); });
  expect(text('a')).toBe(2);
});

describe('rules', () => {
  const setupRules = () => {
    const store = { x: 0, y: 0 };
    const readX = jest.fn((_: null) => store.x);
    const readY = jest.fn((_: null) => store.y);
    const readBoth = jest.fn((_: null) => store.x + store.y);
    const writeBoth = (_: null) => { store.x++; store.y++; };
    const writeY = (_: null) => { store.y++; };
    const Show = ({ query, id }: { query: (x: any) => number, id: string }) =>
      <Text testID={id}>{useSync(query)}</Text>;
    const app = (
      <>
        <Show id="x" query={readX} />
        <Show id="y" query={readY} />
        <Show id="both" query={readBoth} />
      </>
    );
    return { readX, readY, readBoth, writeBoth, writeY, app };
  };

  it('runs the queries named for the mutator, and those that have no rule', async () => {
    const { readX, readY, readBoth, writeBoth, writeY, app } = setupRules();
    addRule({ writeFn: writeBoth, queryFn: readX });
    addRule({ writeFn: writeY, queryFn: readY });
    await render(app);
    [readX, readY, readBoth].forEach((read) => read.mockClear());
    await act(() => { trigger(writeBoth, null); });
    expect(readX).toHaveBeenCalledTimes(1);
    expect(readY).not.toHaveBeenCalled();
    expect(readBoth).toHaveBeenCalledTimes(1);
    expect([text('x'), text('y'), text('both')]).toEqual([1, 0, 2]);

    // Without its rule, readY runs again after any mutator that has rules.
    removeRule({ writeFn: writeY, queryFn: readY });
    await act(() => { trigger(writeBoth, null); });
    expect(text('y')).toBe(2);
    removeRule({ writeFn: writeBoth, queryFn: readX });
  });

  it('does not run a query whose skip function returns true', async () => {
    const { read, add, Show } = setup();
    const skip = jest.fn((written: string, params: { key: string }) => written !== params.key);
    addRule({ writeFn: add, queryFn: read, skip });
    await render(<><Show name="a" /><Show name="b" /></>);
    read.mockClear();
    await act(() => { trigger(add, 'a'); });
    expect(skip).toHaveBeenCalledWith('a', { key: 'b' });
    expect(read.mock.calls).toEqual([[{ key: 'a' }]]);
    expect([text('a'), text('b')]).toEqual([2, 10]);
    removeRule({ writeFn: add, queryFn: read });
  });
});
