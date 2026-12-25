import * as React from 'react';
import { Pressable, Text } from 'react-native';
import { useSync, trigger, addRule } from 'adax-react';

const store = { votes: 0 };
const getVotes = () => store.votes;
const vote = (_: null) => { store.votes++; };
addRule({ writeFn: vote, queryFn: getVotes });

export default function App() {
  const votes = useSync(getVotes);
  return (
    <Pressable onPress={() => trigger(vote, null)}>
      <Text>Votes: {votes}</Text>
    </Pressable>
  );
}
