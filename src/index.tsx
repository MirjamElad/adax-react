import { useEffect, useState, useRef } from "react";
import { subscribe, type QueryOptions as QO, type Result } from 'adax-core';
export { trigger, addRule, removeRule } from 'adax-core';


export interface QueryOptions extends QO {
  dependencyArray?: any[];
  /** @deprecated misspelling of skipInitialQuerying, still accepted */
  skipInitalQuerying?: boolean;
};

// A parameter as text that differs when its value or its type does.
const encode = (name: string, value: any) => {
  if (value === null || typeof value !== 'object') {
    return [typeof value, String(value)];
  }
  /* istanbul ignore next */
  try {
    const json = JSON.stringify(value);
    console.error('WARNING: non scalar prop '+name+' was stringified for the dependency array! Consider providing a custom dependencyArray!');
    return ['object', json];
  } catch (err) {
    console.error('ERROR: unable to stringify ['+name+']! You MUST provide a custom dependencyArray! Details below ...');
    console.error(err);
    throw err;
  }
};

const getDependencyArray = (readFn: Function, paramsObj?: any, options: QueryOptions = {}) => {
  /* istanbul ignore next */
  if (options?.dependencyArray) {
    /* istanbul ignore next */
    return options.dependencyArray;
  }
  // React needs an array of the same length on every render
  const params = paramsObj !== null && typeof paramsObj === 'object'
    ? Object.keys(paramsObj).sort().map((k) => [k, encode(k, paramsObj[k])])
    : encode('params', paramsObj);
  return [readFn, JSON.stringify(params)];
}

const sameDependencies = (a: any[], b: any[]) =>
  a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

export const useSync = <FnType extends (x: any) => any>(
  readFn: FnType,
  paramsObj?: Parameters<FnType>[0],
  options: QueryOptions = {}
): Readonly<ReturnType<FnType>> => {
  const [_, forceUpdate] = useState<number>(0);
  const skip = !!(options.skipInitialQuerying ?? options.skipInitalQuerying);
  const paramsArr = getDependencyArray(readFn, paramsObj, options);
  const read = (): ReturnType<FnType> => skip ? undefined : readFn(paramsObj);
  // The result is kept with the dependencies it was computed for, so that the
  // result for other parameters is never rendered.
  const [first] = useState(() => ({ deps: paramsArr, data: read() }));
  const result = useRef<{ deps: any[], data: ReturnType<FnType> }>(first);
  if (!sameDependencies(result.current.deps, paramsArr)) {
    result.current = { deps: paramsArr, data: read() };
  }
  useEffect(() => {
    const readTrigger = (res: Result) => {
      result.current = { deps: paramsArr, data: res.data };
      forceUpdate((d) => d + 1);
    };
    const { on, off, result: atSubscribe } = subscribe(readTrigger, readFn, paramsObj, {...options, skipInitialQuerying: skip});
    on();
    if (!skip && atSubscribe) {
      // A write between the render and on() is not delivered, so show what
      // subscribe() has just read. An object may have been changed in place, which
      // comparing references cannot show: it is always rendered again.
      const { data } = atSubscribe;
      if ((typeof data === 'object' && data !== null) || !Object.is(data, result.current.data)) {
        readTrigger(atSubscribe);
      }
    }
    return off;
    // eslint-disable-next-line 
  }, paramsArr);
  return result.current.data;
};
