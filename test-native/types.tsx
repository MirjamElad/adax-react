// Type check only: the declarations of the packed package resolve and are not `any`.
import { useSync, trigger, addRule, removeRule, type QueryOptions } from 'adax-react';

type IsAny<T> = 0 extends 1 & T ? true : false;
const typed: [IsAny<typeof useSync>, IsAny<typeof trigger>, IsAny<typeof addRule>,
  IsAny<typeof removeRule>, IsAny<QueryOptions>] = [false, false, false, false, false];

const read = (params: { id: number }) => String(params.id);
const write = (_: number) => {};

export function Check() {
  const value = useSync(read, { id: 1 }, { skipInitialQuerying: false, dependencyArray: [1] });
  const text: string = value;
  // @ts-expect-error the result is a string
  const wrong: number = value;
  // @ts-expect-error the parameters are those of the query
  useSync(read, { id: 'one' });
  trigger(write, 1);
  // @ts-expect-error the parameter is that of the mutator
  trigger(write, 'one');
  return [typed, text, wrong];
}
