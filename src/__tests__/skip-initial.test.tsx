// With the real adax-core: the option that skips the first query run.
import * as React from 'react';
import '@testing-library/jest-dom';
import { render, screen, act } from '@testing-library/react';
import { useSync, trigger, type QueryOptions } from '../index';

const setup = () => {
  const store: Record<string, number> = { a: 1, b: 2 };
  const read = jest.fn(({ key }: { key: string }) => store[key]);
  const write = (_: null) => { store.a++; store.b++; };
  const Show = ({ options, name = 'a' }: { options?: QueryOptions, name?: string }) => {
    const value = useSync(read, { key: name }, options);
    return <span data-testid="value">{value === undefined ? 'none' : value}</span>;
  };
  const shown = () => screen.getByTestId('value').textContent;
  return { read, write, Show, shown };
};

describe.each(['skipInitialQuerying', 'skipInitalQuerying'])('with %s: true', (option) => {
  const options = { [option]: true };

  it('does not run the query until a mutator does', () => {
    const { read, write, Show, shown } = setup();
    render(<Show options={options} />);
    expect(read).toHaveBeenCalledTimes(0);
    expect(shown()).toBe('none');
    act(() => { trigger(write, null); });
    expect(read).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('2');
  });

  it('does not run the query when the parameters change', () => {
    const { read, write, Show, shown } = setup();
    const { rerender } = render(<Show options={options} />);
    rerender(<Show options={options} name="b" />);
    expect(read).toHaveBeenCalledTimes(0);
    expect(shown()).toBe('none');
    act(() => { trigger(write, null); });
    expect(shown()).toBe('3');
  });
});

describe('without the option', () => {
  it('runs the query twice on mount: to render, and to catch up when subscribing', () => {
    const { read, Show, shown } = setup();
    render(<Show />);
    expect(read).toHaveBeenCalledTimes(2);
    expect(shown()).toBe('1');
  });

  it('shows the new result when the parameters change', () => {
    const { Show, shown } = setup();
    const { rerender } = render(<Show />);
    rerender(<Show name="b" />);
    expect(shown()).toBe('2');
  });
});
