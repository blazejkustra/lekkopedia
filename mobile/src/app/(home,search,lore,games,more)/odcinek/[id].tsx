import { Stack, useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Share, StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { EpisodeIntro } from "@/components/episode/EpisodeIntro";
import { Player, usePlayer } from "@/components/episode/Player";
import { QuoteRow, SegmentRow, TopicHeadingRow, TopicRow, TopicSeparator, type Quote } from "@/components/episode/Rows";
import type { EpisodeView } from "@/components/episode/ViewSwitch";
import { HeaderButton } from "@/components/HeaderButton";
import { Loading } from "@/components/Screen";
import { Text } from "@/components/Text";
import { activeIndex, useEpisode, useFullTranscript, type Episode, type Segment, type Topic } from "@/data/archive";
import { siteEpisodeUrl } from "@/lib/site";
import { gutter, useColors } from "@/theme";

type Row =
  | { kind: "topic"; key: string; topic: Topic; index: number }
  | { kind: "quote"; key: string; quote: Quote }
  | { kind: "segment"; key: string; segment: Segment; index: number }
  | { kind: "heading"; key: string; topic: Topic };

const SCROLL_POSITION = 0.25;

function parseSeconds(value: string | undefined) {
  const seconds = Number(value);
  return value && Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : null;
}

function buildRows(view: EpisodeView, topics: Topic[], quotes: Quote[], segments: Segment[]): Row[] {
  if (view === "topics") {
    return topics.map((topic, index) => ({ kind: "topic", key: topic._id, topic, index }));
  }
  if (view === "quotes") {
    return quotes.map((quote, index) => ({ kind: "quote", key: `${quote.startSeconds}-${index}`, quote }));
  }
  return transcriptRows(topics, segments);
}

function transcriptRows(topics: Topic[], segments: Segment[]): Row[] {
  const rows: Row[] = [];
  let heading = -1;
  segments.forEach((segment, index) => {
    const topicIndex = activeIndex(topics, segment.startSeconds);
    if (topicIndex > heading) {
      heading = topicIndex;
      rows.push({ kind: "heading", key: `heading-${topics[topicIndex]._id}`, topic: topics[topicIndex] });
    }
    rows.push({ kind: "segment", key: segment._id, segment, index });
  });
  return rows;
}

function rowOfSegment(rows: Row[], segmentIndex: number) {
  return rows.findIndex((row) => row.kind === "segment" && row.index === segmentIndex);
}

function useScrollToRow(listRef: React.RefObject<FlatList<Row> | null>) {
  const scrollTo = useCallback(
    (index: number) => {
      if (index >= 0) {
        listRef.current?.scrollToIndex({ index, viewPosition: SCROLL_POSITION, animated: true });
      }
    },
    [listRef],
  );
  const onScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      setTimeout(() => scrollTo(index), 100);
    },
    [listRef, scrollTo],
  );
  return { scrollTo, onScrollToIndexFailed };
}

function useSeekOnParamChange(seconds: number | null, seek: (seconds: number) => void) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (seconds !== null) {
      seek(seconds);
    }
  }, [seconds, seek]);
}

function shareUrl(url: string) {
  return Share.share(Platform.OS === "android" ? { message: url } : { url });
}

function ShareButton({ videoId, seconds }: { videoId: string; seconds: number | null }) {
  const share = () => shareUrl(siteEpisodeUrl(videoId, seconds));
  return <HeaderButton sf="square.and.arrow.up" md="share" label="Udostępnij" onPress={share} />;
}

function EmptyView({ view, loading }: { view: EpisodeView; loading: boolean }) {
  if (loading) {
    return <Loading />;
  }
  if (view === "transcript") {
    return (
      <View style={styles.empty}>
        <ChlopaNieMa title="Transkrypcji nie ma." />
      </View>
    );
  }
  return (
    <Text tone="ink2" style={styles.emptyText}>
      {view === "quotes" ? "W tym odcinku nie ma zapisanych cytatów." : "Ten odcinek nie ma jeszcze tematów."}
    </Text>
  );
}

function EpisodeBody({ episode, topics, startSeconds }: { episode: Episode; topics: Topic[]; startSeconds: number | null }) {
  const colors = useColors();
  const { webViewRef, currentTime, setCurrentTime, seek } = usePlayer(startSeconds);
  const [view, setView] = useState<EpisodeView>("topics");
  const [transcriptOpened, setTranscriptOpened] = useState(false);
  const [follow, setFollow] = useState(true);
  const { segments, loading } = useFullTranscript(transcriptOpened ? episode._id : null);
  const listRef = useRef<FlatList<Row>>(null);
  const { scrollTo, onScrollToIndexFailed } = useScrollToRow(listRef);
  useSeekOnParamChange(startSeconds, seek);

  const selectView = (next: EpisodeView) => {
    setView(next);
    if (next === "transcript") {
      setTranscriptOpened(true);
    }
  };

  const activeTopic = activeIndex(topics, currentTime);
  const activeSegment = activeIndex(segments, currentTime);
  const rows = useMemo(() => buildRows(view, topics, episode.quotes, segments), [view, topics, episode.quotes, segments]);

  const initialTopic = useRef(startSeconds === null ? -1 : activeIndex(topics, startSeconds));
  useEffect(() => {
    const timer = setTimeout(() => scrollTo(initialTopic.current), 400);
    return () => clearTimeout(timer);
  }, [scrollTo]);

  useEffect(() => {
    if (view === "transcript" && follow) {
      scrollTo(rowOfSegment(rows, activeSegment));
    }
  }, [view, follow, activeSegment, rows, scrollTo]);

  const renderItem = ({ item }: { item: Row }) => {
    if (item.kind === "topic") {
      return <TopicRow topic={item.topic} active={item.index === activeTopic} onSeek={seek} />;
    }
    if (item.kind === "quote") {
      return <QuoteRow quote={item.quote} onSeek={seek} />;
    }
    if (item.kind === "heading") {
      return <TopicHeadingRow topic={item.topic} onSeek={seek} />;
    }
    return <SegmentRow segment={item.segment} active={item.index === activeSegment} onSeek={seek} />;
  };

  return (
    <View testID="episode-screen" style={[styles.screen, { backgroundColor: colors.page }]}>
      <ShareButton videoId={episode.videoId} seconds={currentTime} />
      <Player
        videoId={episode.videoId}
        startSeconds={startSeconds}
        currentTime={currentTime}
        webViewRef={webViewRef}
        onTime={setCurrentTime}
      />
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderItem}
        extraData={view === "transcript" ? activeSegment : activeTopic}
        initialNumToRender={Math.max(20, topics.length)}
        windowSize={11}
        onScrollToIndexFailed={onScrollToIndexFailed}
        ItemSeparatorComponent={view === "topics" ? TopicSeparator : undefined}
        ListHeaderComponent={
          <EpisodeIntro
            episode={episode}
            topics={topics}
            activeTopic={activeTopic}
            currentTime={currentTime}
            view={view}
            onViewChange={selectView}
            follow={follow}
            onFollowChange={setFollow}
            onSeek={seek}
          />
        }
        ListEmptyComponent={<EmptyView view={view} loading={view === "transcript" && loading} />}
        contentContainerStyle={styles.listContent}
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}

export default function EpisodeScreen() {
  const { id, t } = useLocalSearchParams<{ id: string; t?: string }>();
  const data = useEpisode(id ?? null);
  const colors = useColors();
  const headerHeight = useHeaderHeight();
  const startSeconds = parseSeconds(t);
  return (
    <View style={[styles.screen, { backgroundColor: colors.page, paddingTop: Platform.OS === "ios" ? headerHeight : 0 }]}>
      <Stack.Screen options={{ title: "Odcinek" }} />
      {data === undefined && <Loading />}
      {data === null && (
        <View style={styles.notFound}>
          <ChlopaNieMa title="Odcinka nie ma.">
            <Text>Tego odcinka nie ma w archiwum. Może link jest ucięty.</Text>
          </ChlopaNieMa>
        </View>
      )}
      {data && <EpisodeBody key={data.episode.videoId} episode={data.episode} topics={data.topics} startSeconds={startSeconds} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  notFound: { paddingHorizontal: gutter, paddingTop: 16 },
  listContent: { paddingBottom: 48 },
  empty: { paddingHorizontal: gutter },
  emptyText: { paddingHorizontal: gutter, paddingVertical: 16 },
});
