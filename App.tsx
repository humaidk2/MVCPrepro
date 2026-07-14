/**
 * MVCP repro — inverted FlatList with variable-height chat bubbles.
 * "Add" prepends to data[0]; because the list is inverted, the new
 * row lands at the BOTTOM of the screen (newest message).
 * Header toggle flips maintainVisibleContentPosition on/off; the
 * list remounts on toggle so each mode starts from a clean tree.
 * Pure React Native — no nav / gesture / bottom-sheet providers.
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

type Item = {
  id: string;
  text: string;
  isMyself: boolean;
  showSenderName: boolean;
};

const randBetween = (min: number, max: number) =>
  min + Math.random() * (max - min);

const LOREM =
  'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat'.split(
    ' ',
  );

const makeText = (): string => {
  const wordCount = Math.floor(randBetween(2000, 3000));
  const start = Math.floor(randBetween(0, LOREM.length - wordCount));
  return LOREM.slice(start, start + wordCount).join(' ');
};

// `seed` is only threaded through the initial fill so 2000 rows
// generated in the same millisecond can't collide on id. Runtime
// adds omit it and keep the original Date.now()+random shape.
function makeItem(seed?: number): Item {
  return {
    id: `${Date.now()}-${seed ?? ''}-${Math.random().toString(36).slice(2, 8)}`,
    text: makeText(),
    isMyself: Math.random() > 0.5,
    showSenderName: Math.random() > 0.7,
  };
}

const SEED_COUNT = 5000;
const initialData: Item[] = Array.from({ length: SEED_COUNT }, (_, i) =>
  makeItem(i),
);

function Row({ item }: { item: Item }) {
  const { width: SCREEN_WIDTH } = useWindowDimensions();

  return (
    <View
      style={[
        styles.flexFill,
        { alignItems: item.isMyself ? 'flex-end' : 'flex-start' },
        styles.bubbleNewUser,
      ]}>
      {item.showSenderName && !item.isMyself ? (
        <Text style={styles.senderName}>Some User</Text>
      ) : null}
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: item.isMyself ? '#4a4a7a' : '#2a2a3e',
            maxWidth: SCREEN_WIDTH * 0.75,
          },
          item.isMyself ? styles.bubbleRight : styles.bubbleLeft,
        ]}>
        <Text style={styles.messageText}>{item.text}</Text>
        <View style={styles.messageInfoRow}>
          <Text style={styles.timestamp}>12:34</Text>
          {item.isMyself ? <Text style={styles.readReceipt}>✓✓</Text> : null}
        </View>
      </View>
    </View>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';

  const [data, setData] = useState<Item[]>(initialData);
  const [mvcp, setMvcp] = useState(true);
  const [composerText, setComposerText] = useState('');
  const messageList = useRef<FlatList<Item>>(null);

  const add = useCallback(() => {
    setData(d => [makeItem(), ...d]);
  }, []);

  const renderItem: ListRenderItem<Item> = useCallback(
    ({ item }) => <Row item={item} />,
    [],
  );

  const onScrollToIndexFailed = useCallback(
    ({
      index,
      highestMeasuredFrameIndex,
    }: {
      index: number;
      highestMeasuredFrameIndex: number;
    }) => {
      if (index > highestMeasuredFrameIndex) {
        messageList.current?.scrollToIndex({
          index: highestMeasuredFrameIndex,
        });
      }
    },
    [],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>inverted · {data.length} rows</Text>
        <View style={styles.headerButtons}>
          <Pressable
            style={[styles.btn, mvcp ? styles.btnOn : styles.btnOff]}
            onPress={() => setMvcp(v => !v)}>
            <Text style={styles.btnText}>MVCP {mvcp ? 'ON' : 'OFF'}</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        key={mvcp ? 'mvcp-on' : 'mvcp-off'}
        ref={messageList}
        data={data}
        renderItem={renderItem}
        keyExtractor={i => i.id}
        inverted
        maintainVisibleContentPosition={
          mvcp
            ? { minIndexForVisible: 0, autoscrollToTopThreshold: 10 }
            : undefined
        }
        initialNumToRender={150}
        maxToRenderPerBatch={150}
        windowSize={10}
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
        onScrollToIndexFailed={onScrollToIndexFailed}
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />

      <View style={[styles.composerRow, { paddingBottom: insets.bottom }]}>
        <TouchableOpacity onPress={add} style={styles.button}>
          <Text style={styles.buttonText}>Add</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0b0c' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2a2a2e',
  },
  headerTitle: { color: '#e6e6e6', fontSize: 15, fontWeight: '600' },
  headerButtons: { flexDirection: 'row', gap: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  btnOn: { backgroundColor: '#1f7a3d' },
  btnOff: { backgroundColor: '#4a4a4f' },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  list: { flex: 1 },
  listContent: {
    paddingBottom: 60,
    marginTop: 10,
    paddingHorizontal: 8,
  },
  flexFill: { flex: 1 },
  bubbleNewUser: { marginTop: 6 },
  bubble: {
    minWidth: 36,
    borderRadius: 8,
    padding: 10,
  },
  bubbleLeft: { marginLeft: 16, marginRight: 8 },
  bubbleRight: { marginRight: 16, marginLeft: 8 },
  senderName: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#c0c0e0',
    marginLeft: 18,
    marginBottom: 2,
  },
  messageText: {
    color: '#e0e0e0',
    fontSize: 15,
    lineHeight: 20,
  },
  messageInfoRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  timestamp: {
    color: '#888',
    fontSize: 11,
  },
  readReceipt: {
    color: '#7c7cf0',
    fontSize: 11,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#2a2a3e',
    color: '#e0e0e0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#7c7cf0',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default App;