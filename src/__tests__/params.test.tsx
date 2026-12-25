// With the real adax-core: what is shown, and subscribed to, when the parameters change.
import * as React from 'react';
import '@testing-library/jest-dom';
import { render, screen, act } from '@testing-library/react';
import { useSync, trigger } from '../index';

const setup = <P,>() => {
  const store = { n: 0 };
  const read = (params: P) => `${String(typeof params === 'object' && params ? (params as any).key : params)}@${store.n}`;
  const write = (_: null) => { store.n++; };
  const rendered: string[] = [];
  const Show = ({ params }: { params: P }) => {
    const value = useSync(read, params);
    rendered.push(value);
    return <span data-testid="value">{value}</span>;
  };
  const shown = () => screen.getByTestId('value').textContent;
  return { write, Show, shown, rendered };
};

afterEach(() => { jest.restoreAllMocks(); });

it('never renders the result of the previous parameters', () => {
  const { Show, rendered } = setup<{ key: string }>();
  const { rerender } = render(<Show params={{ key: 'a' }} />);
  rendered.length = 0;
  rerender(<Show params={{ key: 'b' }} />);
  expect(rendered).toEqual(['b@0']);
});

it.each<[string, any, any]>([
  ['a number', 5, 6],
  ['zero and false', 0, false],
  ['a string that grows', 'ab', 'abc'],
  ['null and an empty object', null, {}],
  ['a property going from a number to a string', { key: 1 }, { key: '1' }],
  ['a property going from null to "null"', { key: null }, { key: 'null' }],
])('subscribes again for %s', (_, before, after) => {
  const error = jest.spyOn(console, 'error');
  const read = jest.fn((params: any) => params);
  const Show = ({ params }: { params: any }) => { useSync(read, params); return null; };
  const { rerender } = render(<Show params={before} />);
  read.mockClear();
  rerender(<Show params={after} />);
  expect(read).toHaveBeenLastCalledWith(after);
  act(() => { trigger((_: null) => {}, null); });
  expect(read).toHaveBeenLastCalledWith(after);
  expect(error).not.toHaveBeenCalled();
});

it('accepts a symbol as a parameter value', () => {
  const read = ({ key }: { key: symbol }) => key.description;
  const Show = () => <span data-testid="value">{useSync(read, { key: Symbol('s') })}</span>;
  render(<Show />);
  expect(screen.getByTestId('value').textContent).toBe('s');
});

it('keeps showing updates after the parameters change, in StrictMode', () => {
  const { write, Show, shown } = setup<{ key: string }>();
  const { rerender } = render(<Show params={{ key: 'a' }} />, { wrapper: React.StrictMode });
  rerender(<Show params={{ key: 'b' }} />);
  act(() => { trigger(write, null); });
  expect(shown()).toBe('b@1');
});

it('settles with a query defined inside the component that returns a plain value', () => {
  let renders = 0;
  const Show = () => {
    const value = useSync(() => 1);
    if (++renders > 20) throw new Error('render loop');
    return <span>{value}</span>;
  };
  const { rerender } = render(<Show />);
  rerender(<Show />);
  expect(renders).toBeLessThan(5);
});

it('does not run the query again when the component renders for another reason', () => {
  const read = jest.fn((x: number) => x);
  const Show = (_: { other: number }) => { useSync(read, 1); return null; };
  const { rerender } = render(<Show other={1} />);
  read.mockClear();
  rerender(<Show other={2} />);
  expect(read).not.toHaveBeenCalled();
});
