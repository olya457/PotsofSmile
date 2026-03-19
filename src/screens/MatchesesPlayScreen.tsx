import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  Animated,
  Easing,
  Share,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MatchPlay'>;

type EmotionKey =
  | 'happy'
  | 'surprised'
  | 'sleepy'
  | 'thinking'
  | 'calm'
  | 'playful';

type CardItem = {
  id: string;
  pairId: EmotionKey;
  image: any;
};

const MATCH_PLAY_BG_UNIQUE_V1 = require('../assets/match_play_bg_unique_v1.png');
const MATCH_TITLE_FRAME_UNIQUE_V1 = require('../assets/random_title_frame_unique_v1.png');

const EMOTION_HAPPY_UNIQUE_V1 = require('../assets/emotion/emotion_happy_unique_v1.png');
const EMOTION_SURPRISED_UNIQUE_V1 = require('../assets/emotion/emotion_surprised_unique_v1.png');
const EMOTION_SLEEPY_UNIQUE_V1 = require('../assets/emotion/emotion_sleepy_unique_v1.png');
const EMOTION_THINKING_UNIQUE_V1 = require('../assets/emotion/emotion_thinking_unique_v1.png');
const EMOTION_CALM_UNIQUE_V1 = require('../assets/emotion/emotion_calm_unique_v1.png');
const EMOTION_PLAYFUL_UNIQUE_V1 = require('../assets/emotion/emotion_playful_unique_v1.png');

const EMOTION_PAIRS: Array<{ pairId: EmotionKey; image: any }> = [
  { pairId: 'happy', image: EMOTION_HAPPY_UNIQUE_V1 },
  { pairId: 'surprised', image: EMOTION_SURPRISED_UNIQUE_V1 },
  { pairId: 'sleepy', image: EMOTION_SLEEPY_UNIQUE_V1 },
  { pairId: 'thinking', image: EMOTION_THINKING_UNIQUE_V1 },
  { pairId: 'calm', image: EMOTION_CALM_UNIQUE_V1 },
  { pairId: 'playful', image: EMOTION_PLAYFUL_UNIQUE_V1 },
];

const BEST_SCORE_STORAGE_KEY = 'emotion_match_best_score_v2';
const BEST_TIME_STORAGE_KEY = 'emotion_match_best_time_v2';
const PREVIEW_MS = 1800;
const MATCH_DELAY_MS = 360;
const MISMATCH_DELAY_MS = 700;

function shuffleCards(items: CardItem[]) {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function buildDeck(): CardItem[] {
  const duplicated = EMOTION_PAIRS.flatMap(item => [
    {
      id: `${item.pairId}_a_${Math.random().toString(36).slice(2, 8)}`,
      pairId: item.pairId,
      image: item.image,
    },
    {
      id: `${item.pairId}_b_${Math.random().toString(36).slice(2, 8)}`,
      pairId: item.pairId,
      image: item.image,
    },
  ]);

  return shuffleCards(duplicated);
}

function formatSeconds(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function MatchPlayScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallScreen = height < 760 || width < 360;
  const isVerySmallScreen = height < 700 || width < 340;

  const [cards, setCards] = useState<CardItem[]>(() => buildDeck());
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [moves, setMoves] = useState(0);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [bestTime, setBestTime] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(true);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const finishShownRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(22)).current;

  const titleFrameWidth = useMemo(() => {
    if (width < 340) return 220;
    if (width < 390) return 245;
    return 270;
  }, [width]);

  const titleFrameHeight = useMemo(() => {
    if (width < 340) return 66;
    if (width < 390) return 72;
    return 78;
  }, [width]);

  const cardSize = useMemo(() => {
    if (width < 340) return 54;
    if (width < 390) return 60;
    return 68;
  }, [width]);

  const gap = isVerySmallScreen ? 10 : 12;

  const gridWidth = useMemo(() => {
    return cardSize * 3 + gap * 2;
  }, [cardSize, gap]);

  const totalPairs = EMOTION_PAIRS.length;
  const matchedPairs = matchedIds.length / 2;
  const progressText = `${matchedPairs}/${totalPairs}`;
  const progressRatio = totalPairs > 0 ? matchedPairs / totalPairs : 0;
  const previewOpenedIds = useMemo(() => cards.map(card => card.id), [cards]);
  const visibleOpenedIds = isPreviewing ? previewOpenedIds : openedIds;

  const bottomScrollPadding = Math.max(insets.bottom + 170, 220);

  const clearAllTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (previewTimeoutRef.current) {
      clearTimeout(previewTimeoutRef.current);
      previewTimeoutRef.current = null;
    }
    if (resolveTimeoutRef.current) {
      clearTimeout(resolveTimeoutRef.current);
      resolveTimeoutRef.current = null;
    }
  }, []);

  const startRoundTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
  }, []);

  const stopRoundTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const loadStoredStats = useCallback(async () => {
    try {
      const [bestScoreRaw, bestTimeRaw] = await Promise.all([
        AsyncStorage.getItem(BEST_SCORE_STORAGE_KEY),
        AsyncStorage.getItem(BEST_TIME_STORAGE_KEY),
      ]);

      const parsedBestScore = bestScoreRaw ? Number(bestScoreRaw) : null;
      const parsedBestTime = bestTimeRaw ? Number(bestTimeRaw) : null;

      setBestScore(Number.isFinite(parsedBestScore) ? parsedBestScore : null);
      setBestTime(Number.isFinite(parsedBestTime) ? parsedBestTime : null);
    } catch {
      setBestScore(null);
      setBestTime(null);
    }
  }, []);

  const saveStoredStats = useCallback(async (nextBestScore: number | null, nextBestTime: number | null) => {
    try {
      if (nextBestScore !== null) {
        await AsyncStorage.setItem(BEST_SCORE_STORAGE_KEY, String(nextBestScore));
      }
      if (nextBestTime !== null) {
        await AsyncStorage.setItem(BEST_TIME_STORAGE_KEY, String(nextBestTime));
      }
    } catch {}
  }, []);

  const runIntroAnimation = useCallback(() => {
    fade.setValue(0);
    scale.setValue(0.94);
    translateY.setValue(18);
    contentOpacity.setValue(0);
    contentTranslateY.setValue(22);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 12,
        bounciness: 7,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(90),
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslateY, {
            toValue: 0,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, [contentOpacity, contentTranslateY, fade, scale, translateY]);

  const beginPreview = useCallback(() => {
    stopRoundTimer();
    setIsPaused(false);
    setIsPreviewing(true);
    previewTimeoutRef.current = setTimeout(() => {
      setIsPreviewing(false);
      startRoundTimer();
    }, PREVIEW_MS);
  }, [startRoundTimer, stopRoundTimer]);

  useEffect(() => {
    loadStoredStats();
    runIntroAnimation();
    beginPreview();

    return () => {
      clearAllTimers();
    };
  }, [beginPreview, clearAllTimers, loadStoredStats, runIntroAnimation]);

  useEffect(() => {
    if (!finishShownRef.current && matchedIds.length === cards.length && cards.length > 0) {
      finishShownRef.current = true;
      stopRoundTimer();

      let nextBestScore = bestScore;
      let nextBestTime = bestTime;

      if (bestScore === null || moves < bestScore) {
        nextBestScore = moves;
        setBestScore(moves);
      }

      if (bestTime === null || seconds < bestTime) {
        nextBestTime = seconds;
        setBestTime(seconds);
      }

      void saveStoredStats(nextBestScore, nextBestTime);

      resolveTimeoutRef.current = setTimeout(() => {
        setShowResult(true);
      }, 420);
    }
  }, [bestScore, bestTime, cards.length, matchedIds.length, moves, saveStoredStats, seconds, stopRoundTimer]);

  useEffect(() => {
    if (showResult || isPreviewing || isPaused) {
      stopRoundTimer();
      return;
    }

    startRoundTimer();

    return () => {
      stopRoundTimer();
    };
  }, [isPaused, isPreviewing, showResult, startRoundTimer, stopRoundTimer]);

  const resetGame = useCallback(() => {
    clearAllTimers();
    finishShownRef.current = false;
    setCards(buildDeck());
    setOpenedIds([]);
    setMatchedIds([]);
    setLocked(false);
    setShowResult(false);
    setMoves(0);
    setSeconds(0);
    setCurrentStreak(0);
    setBestStreak(0);
    beginPreview();
  }, [beginPreview, clearAllTimers]);

  const togglePause = useCallback(() => {
    if (showResult || isPreviewing) return;
    setIsPaused(prev => !prev);
  }, [isPreviewing, showResult]);

  const handlePressCard = useCallback(
    (card: CardItem) => {
      if (locked || showResult || isPaused || isPreviewing) return;
      if (visibleOpenedIds.includes(card.id)) return;
      if (matchedIds.includes(card.id)) return;
      if (openedIds.length >= 2) return;

      const nextOpened = [...openedIds, card.id];
      setOpenedIds(nextOpened);

      if (nextOpened.length === 2) {
        setLocked(true);
        setMoves(prev => prev + 1);

        const firstCard = cards.find(item => item.id === nextOpened[0]);
        const secondCard = cards.find(item => item.id === nextOpened[1]);

        const isMatch =
          !!firstCard &&
          !!secondCard &&
          firstCard.pairId === secondCard.pairId &&
          firstCard.id !== secondCard.id;

        if (isMatch) {
          const nextStreak = currentStreak + 1;
          setCurrentStreak(nextStreak);
          setBestStreak(prev => Math.max(prev, nextStreak));

          resolveTimeoutRef.current = setTimeout(() => {
            setMatchedIds(prev => [...prev, nextOpened[0], nextOpened[1]]);
            setOpenedIds([]);
            setLocked(false);
          }, MATCH_DELAY_MS);
        } else {
          setCurrentStreak(0);

          resolveTimeoutRef.current = setTimeout(() => {
            setOpenedIds([]);
            setLocked(false);
          }, MISMATCH_DELAY_MS);
        }
      }
    },
    [cards, currentStreak, isPaused, isPreviewing, locked, matchedIds, openedIds, showResult, visibleOpenedIds],
  );

  const handleShare = useCallback(async () => {
    try {
      const bestMovesText = bestScore !== null ? `\nBest Moves: ${bestScore}` : '';
      const bestTimeText = bestTime !== null ? `\nBest Time: ${formatSeconds(bestTime)}` : '';
      await Share.share({
        message: `Emotion Match\n\nRound Complete\nMoves: ${moves}\nTime: ${formatSeconds(seconds)}\nBest Streak: ${bestStreak}${bestMovesText}${bestTimeText}`,
      });
    } catch {}
  }, [bestScore, bestStreak, bestTime, moves, seconds]);

  const renderCard = (card: CardItem) => {
    const isOpened = visibleOpenedIds.includes(card.id);
    const isMatched = matchedIds.includes(card.id);
    const isVisible = isOpened || isMatched;

    return (
      <Pressable
        key={card.id}
        style={[
          styles.card,
          {
            width: cardSize,
            height: cardSize,
            borderRadius: 9,
            opacity: isMatched ? 0.92 : 1,
          },
          isVisible ? styles.cardOpen : styles.cardClosed,
        ]}
        onPress={() => handlePressCard(card)}
        disabled={locked || isMatched || showResult || isPaused || isPreviewing}
      >
        {isVisible ? (
          <Image source={card.image} resizeMode="cover" style={styles.faceImage} />
        ) : (
          <Text
            style={[
              styles.cardStar,
              {
                fontSize: isVerySmallScreen ? 22 : 26,
              },
            ]}
          >
            ★
          </Text>
        )}
      </Pressable>
    );
  };

  return (
    <ImageBackground source={MATCH_PLAY_BG_UNIQUE_V1} style={styles.bg} resizeMode="cover">
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <Animated.View
          style={[
            styles.root,
            {
              opacity: fade,
              transform: [{ scale }, { translateY }],
            },
          ]}
        >
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingBottom: bottomScrollPadding,
              },
            ]}
          >
            <View style={styles.topContent}>
              <View
                style={[
                  styles.titleWrap,
                  {
                    width: titleFrameWidth,
                    height: titleFrameHeight,
                    marginTop: isVerySmallScreen ? 8 : 14,
                    alignSelf: 'center',
                  },
                ]}
              >
                <Image
                  source={MATCH_TITLE_FRAME_UNIQUE_V1}
                  resizeMode="contain"
                  style={styles.titleFrame}
                />
                <Text
                  style={[
                    styles.titleFrameText,
                    {
                      fontSize: isVerySmallScreen ? 16 : isSmallScreen ? 17 : 18,
                    },
                  ]}
                >
                  Emotion Match
                </Text>
              </View>

              <View
                style={[
                  styles.topRow,
                  {
                    width: Math.min(width * 0.92, 350),
                    marginTop: 10,
                    alignSelf: 'center',
                  },
                ]}
              >
                <Pressable
                  style={[
                    styles.exitButton,
                    {
                      width: isVerySmallScreen ? 72 : 84,
                      height: isVerySmallScreen ? 30 : 34,
                    },
                  ]}
                  onPress={() => navigation.goBack()}
                >
                  <Text
                    style={[
                      styles.exitButtonText,
                      {
                        fontSize: isVerySmallScreen ? 12 : 13,
                      },
                    ]}
                  >
                    Exit
                  </Text>
                </Pressable>

                <View style={styles.statsWrap}>
                  <View style={styles.statPill}>
                    <Text style={styles.statLabel}>Moves</Text>
                    <Text style={styles.statValue}>{moves}</Text>
                  </View>

                  <View style={styles.statPill}>
                    <Text style={styles.statLabel}>Time</Text>
                    <Text style={styles.statValue}>{formatSeconds(seconds)}</Text>
                  </View>

                  <View style={styles.statPill}>
                    <Text style={styles.statLabel}>Pairs</Text>
                    <Text style={styles.statValue}>{progressText}</Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.progressBarWrap,
                  {
                    width: Math.min(width * 0.88, 320),
                    marginTop: 10,
                    alignSelf: 'center',
                  },
                ]}
              >
                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${Math.max(progressRatio * 100, 4)}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              <Animated.View
                style={{
                  width: '100%',
                  alignItems: 'center',
                  opacity: contentOpacity,
                  transform: [{ translateY: contentTranslateY }],
                }}
              >
                {!showResult ? (
                  <>
                    <View
                      style={[
                        styles.topHelperRow,
                        {
                          width: Math.min(width * 0.88, 320),
                          marginTop: isVerySmallScreen ? 10 : 14,
                        },
                      ]}
                    >
                      <View style={styles.helperBadge}>
                        <Text style={styles.helperBadgeText}>
                          {isPreviewing ? 'Preview' : isPaused ? 'Paused' : 'Play'}
                        </Text>
                      </View>

                      <View style={styles.helperBadge}>
                        <Text style={styles.helperBadgeText}>Streak {currentStreak}</Text>
                      </View>

                      <Pressable style={styles.pauseButton} onPress={togglePause}>
                        <Text style={styles.pauseButtonText}>{isPaused ? 'Resume' : 'Pause'}</Text>
                      </Pressable>
                    </View>

                    <View
                      style={[
                        styles.grid,
                        {
                          width: gridWidth,
                          marginTop: isVerySmallScreen ? 18 : 24,
                          rowGap: gap,
                          columnGap: gap,
                        },
                      ]}
                    >
                      {cards.map(renderCard)}
                    </View>

                    <View
                      style={[
                        styles.bottomInfoWrap,
                        {
                          marginTop: isVerySmallScreen ? 26 : 30,
                          paddingHorizontal: 20,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.helperText,
                          {
                            fontSize: isVerySmallScreen ? 12 : 13,
                            width: Math.min(width * 0.84, 300),
                          },
                        ]}
                      >
                        {isPreviewing
                          ? 'Memorize the cards before they close.'
                          : isPaused
                          ? 'The round is paused.'
                          : 'Find and match all emotion pairs as quickly as you can.'}
                      </Text>

                      <View style={styles.bestRow}>
                        {bestScore !== null && (
                          <Text
                            style={[
                              styles.bestText,
                              {
                                fontSize: isVerySmallScreen ? 12 : 13,
                              },
                            ]}
                          >
                            Best Moves: {bestScore}
                          </Text>
                        )}

                        {bestTime !== null && (
                          <Text
                            style={[
                              styles.bestText,
                              {
                                fontSize: isVerySmallScreen ? 12 : 13,
                              },
                            ]}
                          >
                            Best Time: {formatSeconds(bestTime)}
                          </Text>
                        )}

                        <Text
                          style={[
                            styles.bestText,
                            {
                              fontSize: isVerySmallScreen ? 12 : 13,
                            },
                          ]}
                        >
                          Best Streak: {bestStreak}
                        </Text>
                      </View>
                    </View>
                  </>
                ) : (
                  <View
                    style={[
                      styles.resultWrap,
                      {
                        marginTop: isVerySmallScreen ? 24 : 34,
                        paddingHorizontal: 20,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.resultTitle,
                        {
                          marginTop: 8,
                          fontSize: isVerySmallScreen ? 24 : 28,
                        },
                      ]}
                    >
                      Round Complete
                    </Text>

                    <Text
                      style={[
                        styles.resultText,
                        {
                          width: isVerySmallScreen ? width * 0.78 : width * 0.72,
                          marginTop: 10,
                          fontSize: isVerySmallScreen ? 13 : 15,
                          lineHeight: isVerySmallScreen ? 21 : 24,
                        },
                      ]}
                    >
                      You matched all the emotions in {moves} moves and {formatSeconds(seconds)}.
                    </Text>

                    <View style={styles.resultStatsPanel}>
                      <View style={styles.resultStatPill}>
                        <Text style={styles.resultStatLabel}>Moves</Text>
                        <Text style={styles.resultStatValue}>{moves}</Text>
                      </View>

                      <View style={styles.resultStatPill}>
                        <Text style={styles.resultStatLabel}>Time</Text>
                        <Text style={styles.resultStatValue}>{formatSeconds(seconds)}</Text>
                      </View>

                      <View style={styles.resultStatPill}>
                        <Text style={styles.resultStatLabel}>Best Streak</Text>
                        <Text style={styles.resultStatValue}>{bestStreak}</Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.resultButtonsRow,
                        {
                          marginTop: isVerySmallScreen ? 22 : 28,
                        },
                      ]}
                    >
                      <Pressable
                        style={[
                          styles.smallActionButton,
                          {
                            width: isVerySmallScreen ? 42 : 46,
                            height: isVerySmallScreen ? 36 : 40,
                          },
                        ]}
                        onPress={handleShare}
                      >
                        <Text style={styles.smallActionButtonText}>↗</Text>
                      </Pressable>

                      <Pressable
                        style={[
                          styles.tryAgainButton,
                          {
                            width: isVerySmallScreen ? 140 : 152,
                            height: isVerySmallScreen ? 36 : 40,
                            marginHorizontal: 8,
                          },
                        ]}
                        onPress={resetGame}
                      >
                        <Text
                          style={[
                            styles.tryAgainButtonText,
                            {
                              fontSize: isVerySmallScreen ? 15 : 16,
                            },
                          ]}
                        >
                          Try Again
                        </Text>
                      </Pressable>

                      <Pressable
                        style={[
                          styles.smallActionButton,
                          {
                            width: isVerySmallScreen ? 42 : 46,
                            height: isVerySmallScreen ? 36 : 40,
                          },
                        ]}
                        onPress={() => navigation.goBack()}
                      >
                        <Text style={styles.smallActionButtonText}>⌂</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </Animated.View>
            </View>
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  topContent: {
    width: '100%',
    alignItems: 'center',
  },
  titleWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleFrame: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  titleFrameText: {
    color: '#FFF7F8',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exitButton: {
    borderRadius: 8,
    backgroundColor: '#A33CFF',
    borderWidth: 1,
    borderColor: '#D5B3FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exitButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
  },
  statsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statPill: {
    minWidth: 70,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(95, 24, 173, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(213, 179, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    color: '#F6E8FF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 1,
  },
  progressBarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBarTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(213, 179, 255, 0.7)',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFD84D',
  },
  topHelperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  helperBadge: {
    minWidth: 78,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(95, 24, 173, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(213, 179, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  pauseButton: {
    minWidth: 84,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseButtonText: {
    color: '#FFF6E4',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  card: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardClosed: {
    backgroundColor: '#8F2CF5',
    borderWidth: 1.5,
    borderColor: '#6C20B7',
  },
  cardOpen: {
    backgroundColor: '#8B0000',
    borderWidth: 1.5,
    borderColor: '#6B0000',
  },
  cardStar: {
    color: '#FFD84D',
    fontWeight: '900',
    textAlign: 'center',
  },
  faceImage: {
    width: '100%',
    height: '100%',
  },
  bottomInfoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    color: '#FFF7F8',
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 18,
  },
  bestRow: {
    marginTop: 18,
    alignItems: 'center',
    gap: 8,
  },
  bestText: {
    color: '#FFE282',
    fontWeight: '900',
    textAlign: 'center',
  },
  resultWrap: {
    width: '100%',
    alignItems: 'center',
  },
  resultTitle: {
    color: '#C4A06A',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  resultText: {
    color: '#3A2D22',
    fontWeight: '700',
    textAlign: 'center',
  },
  resultStatsPanel: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  resultStatPill: {
    minWidth: 92,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFF5D8',
    borderWidth: 1.5,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultStatLabel: {
    color: '#7A5115',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultStatValue: {
    color: '#1A120B',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 3,
  },
  resultButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  smallActionButton: {
    borderRadius: 8,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallActionButtonText: {
    color: '#FFF6E4',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  tryAgainButton: {
    borderRadius: 8,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tryAgainButtonText: {
    color: '#FFF6E4',
    fontWeight: '900',
    textAlign: 'center',
  },
});