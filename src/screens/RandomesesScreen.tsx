import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  Share,
  Animated,
  Easing,
  useWindowDimensions,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Step = 'intro' | 'task' | 'done' | 'history' | 'saved';

type HistoryItem = {
  id: string;
  thought: string;
  spark: string;
  createdAt: number;
};

type SavedCombo = {
  id: string;
  thought: string;
  spark: string;
  createdAt: number;
};

const RANDOM_BG_UNIQUE_V1 = require('../assets/random_bg_unique_v1.png');
const RANDOM_TITLE_FRAME_UNIQUE_V1 = require('../assets/random_title_frame_unique_v1.png');
const RANDOM_SPARK_IMAGE_UNIQUE_V1 = require('../assets/random_spark_image_unique_v1.png');
const RANDOM_RESULT_LEPRECHAUN_UNIQUE_V1 = require('../assets/random_result_leprechaun_unique_v1.png');

const STORAGE_STATS_KEY = 'random_spark_stats_v3';
const STORAGE_HISTORY_KEY = 'random_spark_history_v3';
const STORAGE_SAVED_KEY = 'random_spark_saved_v3';

const thoughts = [
  'Every small step you take today quietly builds the future you dream about.',
  'Some days begin slowly, but even the quietest start can grow into something meaningful.',
  'A tiny action done with intention can change the direction of an entire day.',
  'You don’t need a perfect plan—just the courage to begin with one simple step.',
  'Progress often hides in the smallest efforts that no one else notices.',
  'The best days are not always planned; sometimes they begin with one unexpected spark.',
  'Your energy shapes the world around you—bring curiosity, and the day will answer.',
  'A moment of effort today can become tomorrow’s quiet success.',
  'Even the simplest idea can grow into something remarkable when you give it attention.',
  'Every day carries a new possibility—sometimes all it needs is for you to notice it.',
  'A new day does not ask for perfection—only a small beginning.',
  'Sometimes the quiet choice to move forward is the bravest step you can take.',
  'A simple moment of curiosity can turn an ordinary day into a story worth telling.',
  'Great things rarely start loud; they begin with one calm decision.',
  'When you give a little effort to today, tomorrow quietly becomes easier.',
  'Not every step needs to be big—what matters is that you keep walking.',
  'A single good thought can brighten more than just one moment.',
  'Every day hides something interesting for those who are willing to notice it.',
  'Small ideas have a strange habit of growing into meaningful things.',
  'The best discoveries often begin with the simplest action.',
  'The direction of your day often changes with the very first choice you make.',
  'A quiet moment of effort today can echo far into tomorrow.',
  'Progress rarely arrives all at once—it grows through many small attempts.',
  'Some of the best outcomes begin with nothing more than a simple try.',
  'A calm mind can find opportunities where others only see routine.',
  'Every day offers a new page, even if yesterday felt unfinished.',
  'The smallest action can be the start of something unexpectedly meaningful.',
  'What seems like a tiny step today may later become an important turning point.',
  'Curiosity has a way of opening doors that routine keeps closed.',
  'When you stay open to new moments, the day becomes richer than expected.',
  'Not every effort will be noticed, but each one still moves you forward.',
  'A good day often begins with the decision to try something small.',
  'Even a short pause to reflect can change how the rest of the day unfolds.',
  'Meaningful progress is built from many quiet actions.',
  'Sometimes the most valuable thing you can do is simply continue.',
  'Every moment holds the chance to create a better next step.',
  'The path forward often appears only after you begin walking.',
  'A thoughtful action today can quietly shape tomorrow’s possibilities.',
  'What feels ordinary now may later become an important memory.',
  'Each new day carries something worth discovering.',
];

const sparks = [
  'Write down one idea that came to your mind today.',
  'Take five minutes to organize something around you.',
  'Look outside and notice three things you haven’t paid attention to before.',
  'Think of one small goal you can complete before the end of the day.',
  'Send a short message to someone you haven’t talked to in a while.',
  'Write one sentence describing how your day feels so far.',
  'Find something around you that inspires a new idea.',
  'Spend a few minutes observing your surroundings without distractions.',
  'Write down one thing you would like to try this week.',
  'Notice something small that makes your day a little better.',
  'Clean or rearrange one small space around you.',
  'Think of one interesting place you would like to visit someday.',
  'Write one positive thought about today.',
  'Look at the sky for a moment and simply observe the clouds.',
  'Take a short walk and notice something new around you.',
  'Write down three words that describe your current mood.',
  'Read one page from a book or article.',
  'Think about one thing you learned recently.',
  'Imagine one small project you could start someday.',
  'Take a moment to slow down and enjoy the present moment.',
  'Write down one small goal for tomorrow.',
  'Look around and find one object you haven’t noticed before.',
  'Spend a few minutes thinking about a place you would like to visit.',
  'Write one short idea for something creative you could try.',
  'Organize one small folder on your phone or computer.',
  'Step outside for a few minutes and observe your surroundings.',
  'Write three things that caught your attention today.',
  'Think of one skill you would like to learn in the future.',
  'Take a moment to stretch and reset your posture.',
  'Notice one detail in your environment that you usually ignore.',
  'Write one sentence about something interesting you saw today.',
  'Spend five minutes thinking about a new idea or project.',
  'Look at something familiar and try to see it from a new perspective.',
  'Write down one thing you would like to improve this week.',
  'Take a moment to slow down and focus on your surroundings.',
  'Think about one place where you feel comfortable and relaxed.',
  'Write one thing you would like to remember from today.',
  'Notice one sound around you that you usually overlook.',
  'Imagine one simple activity that could make tomorrow more interesting.',
  'Take a short pause and reflect on how the day is going so far.',
];

const safeParse = <T,>(value: string | null, fallback: T): T => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const createId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const pickRandomExcluding = (items: string[], exclude?: string) => {
  if (items.length <= 1) return items[0];
  let picked = items[Math.floor(Math.random() * items.length)];
  while (picked === exclude) {
    picked = items[Math.floor(Math.random() * items.length)];
  }
  return picked;
};

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;
};

export default function RandomScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallScreen = height < 760 || width < 360;
  const isVerySmallScreen = height < 700 || width < 340;
  const isCompactResultScreen = height < 760;

  const [step, setStep] = useState<Step>('intro');
  const [thought, setThought] = useState(() => pickRandomExcluding(thoughts));
  const [spark, setSpark] = useState(() => pickRandomExcluding(sparks));
  const [completed, setCompleted] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [savedCombos, setSavedCombos] = useState<SavedCombo[]>([]);
  const [loadingReady, setLoadingReady] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(22)).current;
  const toggleAnim = useRef(new Animated.Value(0)).current;
  const doneTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const titleFrameWidth = useMemo(() => {
    if (width < 340) return 228;
    if (width < 390) return 248;
    return 278;
  }, [width]);

  const titleFrameHeight = useMemo(() => {
    if (width < 340) return 66;
    if (width < 390) return 74;
    return 82;
  }, [width]);

  const topImageSize = useMemo(() => {
    if (width < 340) return 138;
    if (width < 390) return 162;
    return 198;
  }, [width]);

  const resultImageSize = useMemo(() => {
    if (height < 700 || width < 340) return 104;
    if (height < 760 || width < 390) return 128;
    return 172;
  }, [height, width]);

  const mainCardWidth = useMemo(() => {
    if (width < 340) return width * 0.86;
    if (width < 390) return width * 0.82;
    return width * 0.78;
  }, [width]);

  const taskCardWidth = useMemo(() => {
    if (width < 340) return width * 0.9;
    if (width < 390) return width * 0.87;
    return width * 0.82;
  }, [width]);

  const resultCardWidth = useMemo(() => {
    if (width < 340) return width * 0.84;
    if (width < 390) return width * 0.8;
    return width * 0.74;
  }, [width]);

  const listCardWidth = useMemo(() => {
    if (width < 340) return width * 0.9;
    if (width < 390) return width * 0.87;
    return width * 0.83;
  }, [width]);

  const orangeButtonWidth = useMemo(() => {
    if (width < 340) return 210;
    if (width < 390) return 232;
    return 252;
  }, [width]);

  const currentComboId = useMemo(() => `${thought}__${spark}`, [thought, spark]);
  const isCurrentSaved = useMemo(
    () => savedCombos.some(item => item.id === currentComboId),
    [currentComboId, savedCombos],
  );

  const recentHistory = useMemo(() => history.slice(0, 3), [history]);

  const savedFiltered = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    if (!q) return savedCombos;
    return savedCombos.filter(item =>
      item.thought.toLowerCase().includes(q) || item.spark.toLowerCase().includes(q),
    );
  }, [savedCombos, savedSearch]);

  const historyFiltered = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return history;
    return history.filter(item =>
      item.thought.toLowerCase().includes(q) || item.spark.toLowerCase().includes(q),
    );
  }, [history, historySearch]);

  const toggleTranslateX = toggleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, isVerySmallScreen ? 34 : 40],
  });

  const bottomSafeSpace = useMemo(() => {
    return Math.max(insets.bottom + 96, 116);
  }, [insets.bottom]);

  const runScreenAnimation = useCallback(() => {
    fade.setValue(0);
    scale.setValue(0.94);
    translateY.setValue(16);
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

  const runToggleAnimation = useCallback(
    (value: boolean) => {
      Animated.spring(toggleAnim, {
        toValue: value ? 1 : 0,
        useNativeDriver: true,
        speed: 18,
        bounciness: 5,
      }).start();
    },
    [toggleAnim],
  );

  const persistStats = useCallback(async (nextCompleted: number, nextRevealed: number) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_STATS_KEY,
        JSON.stringify({
          completedCount: nextCompleted,
          revealedCount: nextRevealed,
        }),
      );
    } catch {}
  }, []);

  const persistHistory = useCallback(async (items: HistoryItem[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(items));
    } catch {}
  }, []);

  const persistSaved = useCallback(async (items: SavedCombo[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(items));
    } catch {}
  }, []);

  const loadStoredData = useCallback(async () => {
    try {
      const [statsRaw, historyRaw, savedRaw] = await Promise.all([
        AsyncStorage.getItem(STORAGE_STATS_KEY),
        AsyncStorage.getItem(STORAGE_HISTORY_KEY),
        AsyncStorage.getItem(STORAGE_SAVED_KEY),
      ]);

      const stats = safeParse(statsRaw, { completedCount: 0, revealedCount: 0 });
      const nextHistory = safeParse<HistoryItem[]>(historyRaw, []);
      const nextSaved = safeParse<SavedCombo[]>(savedRaw, []);

      setCompletedCount(typeof stats.completedCount === 'number' ? stats.completedCount : 0);
      setRevealedCount(typeof stats.revealedCount === 'number' ? stats.revealedCount : 0);
      setHistory(Array.isArray(nextHistory) ? nextHistory : []);
      setSavedCombos(Array.isArray(nextSaved) ? nextSaved : []);
    } finally {
      setLoadingReady(true);
    }
  }, []);

  const clearDoneTimeout = useCallback(() => {
    if (doneTimeoutRef.current) {
      clearTimeout(doneTimeoutRef.current);
      doneTimeoutRef.current = null;
    }
  }, []);

  const refreshThoughtOnly = useCallback(() => {
    setThought(prev => pickRandomExcluding(thoughts, prev));
  }, []);

  const refreshSparkOnly = useCallback(() => {
    setSpark(prev => pickRandomExcluding(sparks, prev));
  }, []);

  const generateNewContent = useCallback(() => {
    setThought(prev => pickRandomExcluding(thoughts, prev));
    setSpark(prev => pickRandomExcluding(sparks, prev));
    setCompleted(false);
    runToggleAnimation(false);
  }, [runToggleAnimation]);

  const resetToFirstPage = useCallback(() => {
    clearDoneTimeout();
    setStep('intro');
    setCompleted(false);
    setThought(prev => pickRandomExcluding(thoughts, prev));
    setSpark(prev => pickRandomExcluding(sparks, prev));
    setSavedSearch('');
    setHistorySearch('');
    runToggleAnimation(false);
  }, [clearDoneTimeout, runToggleAnimation]);

  useFocusEffect(
    useCallback(() => {
      if (!loadingReady) {
        loadStoredData();
      }
      resetToFirstPage();

      return () => {
        clearDoneTimeout();
      };
    }, [clearDoneTimeout, loadStoredData, loadingReady, resetToFirstPage]),
  );

  useEffect(() => {
    runScreenAnimation();
  }, [step, thought, spark, runScreenAnimation]);

  const handleReveal = useCallback(async () => {
    clearDoneTimeout();
    setStep('task');
    setCompleted(false);
    runToggleAnimation(false);
    setThought(prev => pickRandomExcluding(thoughts, prev));
    setSpark(prev => pickRandomExcluding(sparks, prev));

    const nextRevealed = revealedCount + 1;
    setRevealedCount(nextRevealed);
    await persistStats(completedCount, nextRevealed);
  }, [clearDoneTimeout, completedCount, persistStats, revealedCount, runToggleAnimation]);

  const handleToggleComplete = useCallback(async () => {
    const nextValue = !completed;
    setCompleted(nextValue);
    runToggleAnimation(nextValue);
    clearDoneTimeout();

    if (nextValue) {
      const nextCompletedCount = completedCount + 1;
      const historyItem: HistoryItem = {
        id: createId(),
        thought,
        spark,
        createdAt: Date.now(),
      };
      const nextHistory = [historyItem, ...history].slice(0, 20);

      setCompletedCount(nextCompletedCount);
      setHistory(nextHistory);

      await Promise.all([
        persistStats(nextCompletedCount, revealedCount),
        persistHistory(nextHistory),
      ]);

      doneTimeoutRef.current = setTimeout(() => {
        setStep('done');
      }, 220);
    }
  }, [
    clearDoneTimeout,
    completed,
    completedCount,
    history,
    persistHistory,
    persistStats,
    revealedCount,
    runToggleAnimation,
    spark,
    thought,
  ]);

  const handleTryAgain = useCallback(async () => {
    clearDoneTimeout();
    generateNewContent();
    setStep('task');

    const nextRevealed = revealedCount + 1;
    setRevealedCount(nextRevealed);
    await persistStats(completedCount, nextRevealed);
  }, [clearDoneTimeout, completedCount, generateNewContent, persistStats, revealedCount]);

  const handleBackToSparks = useCallback(() => {
    resetToFirstPage();
  }, [resetToFirstPage]);

  const handleExit = useCallback(() => {
    resetToFirstPage();
  }, [resetToFirstPage]);

  const handleShare = useCallback(async () => {
    const text =
      step === 'done'
        ? `Random Spark\n\nA Thought for the Day:\n${thought}\n\nTask:\n${spark}\n\nWell done!`
        : `Random Spark\n\nA Thought for the Day:\n${thought}\n\nTask:\n${spark}`;

    try {
      await Share.share({ message: text });
    } catch {}
  }, [spark, step, thought]);

  const handleShareCombo = useCallback(async (combo: { thought: string; spark: string }) => {
    try {
      await Share.share({
        message: `Random Spark\n\nA Thought for the Day:\n${combo.thought}\n\nTask:\n${combo.spark}`,
      });
    } catch {}
  }, []);

  const handleToggleSave = useCallback(async () => {
    const exists = savedCombos.some(item => item.id === currentComboId);

    if (exists) {
      const nextSaved = savedCombos.filter(item => item.id !== currentComboId);
      setSavedCombos(nextSaved);
      await persistSaved(nextSaved);
      return;
    }

    const nextItem: SavedCombo = {
      id: currentComboId,
      thought,
      spark,
      createdAt: Date.now(),
    };
    const nextSaved = [nextItem, ...savedCombos].slice(0, 30);
    setSavedCombos(nextSaved);
    await persistSaved(nextSaved);
  }, [currentComboId, persistSaved, savedCombos, spark, thought]);

  const handleDeleteSavedItem = useCallback(
    async (id: string) => {
      const nextSaved = savedCombos.filter(item => item.id !== id);
      setSavedCombos(nextSaved);
      await persistSaved(nextSaved);
    },
    [persistSaved, savedCombos],
  );

  const handleClearHistory = useCallback(() => {
    Alert.alert('Clear history', 'Do you want to remove all history items?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setHistory([]);
          await persistHistory([]);
        },
      },
    ]);
  }, [persistHistory]);

  const handleClearSaved = useCallback(() => {
    Alert.alert('Clear saved', 'Do you want to remove all saved items?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setSavedCombos([]);
          await persistSaved([]);
        },
      },
    ]);
  }, [persistSaved]);

  return (
    <ImageBackground source={RANDOM_BG_UNIQUE_V1} style={styles.bg} resizeMode="cover">
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: isVerySmallScreen ? 6 : 10,
              paddingBottom: bottomSafeSpace,
            },
          ]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View
            style={{
              opacity: fade,
              transform: [{ scale }, { translateY }],
              width: '100%',
              alignItems: 'center',
            }}
          >
            <View
              style={[
                styles.titleWrap,
                {
                  width: titleFrameWidth,
                  height: titleFrameHeight,
                  marginTop: isVerySmallScreen ? 4 : 8,
                },
              ]}
            >
              <Image
                source={RANDOM_TITLE_FRAME_UNIQUE_V1}
                resizeMode="contain"
                style={styles.titleFrame}
              />
              <Text
                style={[
                  styles.titleFrameText,
                  {
                    fontSize: isVerySmallScreen ? 17 : isSmallScreen ? 18 : 20,
                  },
                ]}
              >
                Random Spark
              </Text>
            </View>

            <View
              style={[
                styles.topStatsWrap,
                {
                  width: Math.min(width * 0.92, 360),
                  marginTop: 8,
                },
              ]}
            >
              <View style={styles.topStatBadge}>
                <Text style={styles.topStatLabel}>Done</Text>
                <Text style={styles.topStatValue}>{completedCount}</Text>
              </View>

              <View style={styles.topStatBadge}>
                <Text style={styles.topStatLabel}>Revealed</Text>
                <Text style={styles.topStatValue}>{revealedCount}</Text>
              </View>

              <View style={styles.topStatBadge}>
                <Text style={styles.topStatLabel}>Saved</Text>
                <Text style={styles.topStatValue}>{savedCombos.length}</Text>
              </View>
            </View>

            <View
              style={[
                styles.segmentRow,
                {
                  width: listCardWidth,
                  marginTop: 10,
                },
              ]}
            >
              <Pressable
                style={[styles.segmentButton, step === 'intro' ? styles.segmentButtonActive : null]}
                onPress={() => setStep('intro')}
              >
                <Text style={[styles.segmentText, step === 'intro' ? styles.segmentTextActive : null]}>
                  Home
                </Text>
              </Pressable>

              <Pressable
                style={[styles.segmentButton, step === 'history' ? styles.segmentButtonActive : null]}
                onPress={() => setStep('history')}
              >
                <Text style={[styles.segmentText, step === 'history' ? styles.segmentTextActive : null]}>
                  History
                </Text>
              </Pressable>

              <Pressable
                style={[styles.segmentButton, step === 'saved' ? styles.segmentButtonActive : null]}
                onPress={() => setStep('saved')}
              >
                <Text style={[styles.segmentText, step === 'saved' ? styles.segmentTextActive : null]}>
                  Saved
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.exitTopWrap,
                {
                  minHeight: isVerySmallScreen ? 28 : 34,
                  marginTop: 8,
                },
              ]}
            >
              {(step === 'task' || step === 'done') && (
                <View style={styles.topActionRow}>
                  <Pressable style={styles.exitTopButton} onPress={handleExit}>
                    <Text style={styles.exitTopButtonText}>Exit</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.exitTopButton, isCurrentSaved ? styles.exitTopButtonSaved : null]}
                    onPress={handleToggleSave}
                  >
                    <Text style={styles.exitTopButtonText}>
                      {isCurrentSaved ? 'Saved' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            <Animated.View
              style={{
                width: '100%',
                alignItems: 'center',
                opacity: contentOpacity,
                transform: [{ translateY: contentTranslateY }],
              }}
            >
              {step === 'intro' && (
                <>
                  <Image
                    source={RANDOM_SPARK_IMAGE_UNIQUE_V1}
                    resizeMode="contain"
                    style={[
                      styles.sparkImage,
                      {
                        width: topImageSize,
                        height: topImageSize,
                        marginTop: isVerySmallScreen ? 2 : 8,
                      },
                    ]}
                  />

                  <Text
                    style={[
                      styles.sectionTitle,
                      {
                        marginTop: isVerySmallScreen ? 0 : 8,
                        fontSize: isVerySmallScreen ? 22 : isSmallScreen ? 26 : 30,
                      },
                    ]}
                  >
                    A Little Spark of Chance
                  </Text>

                  <View
                    style={[
                      styles.infoCard,
                      {
                        width: mainCardWidth,
                        paddingHorizontal: isVerySmallScreen ? 12 : 16,
                        paddingVertical: isVerySmallScreen ? 10 : 14,
                        marginTop: 10,
                        borderRadius: isVerySmallScreen ? 10 : 12,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.infoCardText,
                        {
                          fontSize: isVerySmallScreen ? 13 : 15,
                          lineHeight: isVerySmallScreen ? 19 : 22,
                        },
                      ]}
                    >
                      Give the wheel of chance a gentle tap. A tiny quest and a bright thought are waiting for you.
                    </Text>
                  </View>

                  {recentHistory.length > 0 && (
                    <View
                      style={[
                        styles.historyCard,
                        {
                          width: mainCardWidth,
                          marginTop: 12,
                          paddingHorizontal: isVerySmallScreen ? 12 : 16,
                          paddingVertical: isVerySmallScreen ? 10 : 12,
                        },
                      ]}
                    >
                      <Text style={styles.historyTitle}>Recent sparks</Text>
                      {recentHistory.map(item => (
                        <Text key={item.id} style={styles.historyItem} numberOfLines={2}>
                          • {item.spark}
                        </Text>
                      ))}
                    </View>
                  )}

                  <Pressable
                    style={[
                      styles.orangeButton,
                      {
                        width: orangeButtonWidth,
                        height: isVerySmallScreen ? 42 : 46,
                        marginTop: isVerySmallScreen ? 18 : 26,
                      },
                    ]}
                    onPress={handleReveal}
                  >
                    <Text
                      style={[
                        styles.orangeButtonText,
                        {
                          fontSize: isVerySmallScreen ? 15 : 18,
                        },
                      ]}
                    >
                      Reveal Today’s Spark
                    </Text>
                  </Pressable>
                </>
              )}

              {step === 'task' && (
                <>
                  <Text
                    style={[
                      styles.sectionHeader,
                      {
                        marginTop: isVerySmallScreen ? 8 : 16,
                        fontSize: isVerySmallScreen ? 21 : isSmallScreen ? 25 : 30,
                      },
                    ]}
                  >
                    A Thought for the Day
                  </Text>

                  <View
                    style={[
                      styles.utilityRow,
                      {
                        width: taskCardWidth,
                        marginTop: 10,
                      },
                    ]}
                  >
                    <Pressable style={styles.utilityButton} onPress={refreshThoughtOnly}>
                      <Text style={styles.utilityButtonText}>New thought</Text>
                    </Pressable>

                    <Pressable style={styles.utilityButton} onPress={refreshSparkOnly}>
                      <Text style={styles.utilityButtonText}>New task</Text>
                    </Pressable>
                  </View>

                  <View
                    style={[
                      styles.thoughtCard,
                      {
                        width: taskCardWidth,
                        marginTop: 10,
                        paddingHorizontal: isVerySmallScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 11 : 14,
                        borderRadius: isVerySmallScreen ? 10 : 12,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.thoughtText,
                        {
                          fontSize: isVerySmallScreen ? 13 : 15,
                          lineHeight: isVerySmallScreen ? 20 : 23,
                        },
                      ]}
                    >
                      {thought}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.taskCard,
                      {
                        width: taskCardWidth,
                        marginTop: 12,
                        paddingHorizontal: isVerySmallScreen ? 12 : 16,
                        paddingVertical: isVerySmallScreen ? 12 : 16,
                        borderRadius: isVerySmallScreen ? 10 : 12,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.starIcon,
                        {
                          fontSize: isVerySmallScreen ? 28 : 34,
                          lineHeight: isVerySmallScreen ? 28 : 34,
                          marginBottom: 10,
                        },
                      ]}
                    >
                      ★
                    </Text>

                    <Text
                      style={[
                        styles.taskText,
                        {
                          fontSize: isVerySmallScreen ? 16 : isSmallScreen ? 20 : 23,
                          lineHeight: isVerySmallScreen ? 24 : isSmallScreen ? 30 : 34,
                        },
                      ]}
                    >
                      {spark}
                    </Text>

                    <View
                      style={[
                        styles.toggleWrap,
                        {
                          marginTop: 14,
                          minHeight: isVerySmallScreen ? 64 : 74,
                          paddingLeft: isVerySmallScreen ? 14 : 18,
                          paddingRight: isVerySmallScreen ? 10 : 12,
                          paddingVertical: isVerySmallScreen ? 8 : 10,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.toggleHint,
                          {
                            fontSize: isVerySmallScreen ? 11 : 13,
                            lineHeight: isVerySmallScreen ? 16 : 18,
                          },
                        ]}
                      >
                        Tap if you believe the task is complete.
                      </Text>

                      <View
                        style={[
                          styles.toggleTrack,
                          {
                            width: isVerySmallScreen ? 72 : 82,
                            height: isVerySmallScreen ? 36 : 42,
                          },
                          completed ? styles.toggleTrackActive : null,
                        ]}
                      >
                        <Pressable style={styles.toggleTouch} onPress={handleToggleComplete}>
                          <Animated.View
                            style={[
                              styles.toggleThumb,
                              {
                                width: isVerySmallScreen ? 28 : 34,
                                height: isVerySmallScreen ? 28 : 34,
                                borderRadius: isVerySmallScreen ? 14 : 17,
                                transform: [{ translateX: toggleTranslateX }],
                              },
                              completed ? styles.toggleThumbActive : null,
                            ]}
                          >
                            {completed ? (
                              <Text
                                style={[
                                  styles.toggleCheck,
                                  {
                                    fontSize: isVerySmallScreen ? 14 : 17,
                                  },
                                ]}
                              >
                                ✓
                              </Text>
                            ) : null}
                          </Animated.View>
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  {!completed && (
                    <Pressable
                      style={[
                        styles.purpleButton,
                        {
                          minWidth: isVerySmallScreen ? 150 : 180,
                          height: isVerySmallScreen ? 40 : 46,
                          marginTop: isVerySmallScreen ? 14 : 18,
                        },
                      ]}
                      onPress={handleTryAgain}
                    >
                      <Text
                        style={[
                          styles.purpleButtonText,
                          {
                            fontSize: isVerySmallScreen ? 15 : 18,
                          },
                        ]}
                      >
                        Try Again
                      </Text>
                    </Pressable>
                  )}

                  {completed && (
                    <Pressable
                      style={[
                        styles.greenButton,
                        {
                          minWidth: isVerySmallScreen ? 140 : 160,
                          height: isVerySmallScreen ? 40 : 44,
                          marginTop: isVerySmallScreen ? 14 : 18,
                        },
                      ]}
                      onPress={() => setStep('done')}
                    >
                      <Text
                        style={[
                          styles.greenButtonText,
                          {
                            fontSize: isVerySmallScreen ? 15 : 18,
                          },
                        ]}
                      >
                        Continue
                      </Text>
                    </Pressable>
                  )}
                </>
              )}

              {step === 'done' && (
                <>
                  <View
                    style={[
                      styles.resultCard,
                      {
                        width: resultCardWidth,
                        marginTop: isVerySmallScreen ? 6 : 12,
                        paddingHorizontal: isVerySmallScreen ? 12 : isCompactResultScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 10 : isCompactResultScreen ? 12 : 18,
                        borderRadius: isVerySmallScreen ? 14 : 18,
                      },
                    ]}
                  >
                    <Image
                      source={RANDOM_RESULT_LEPRECHAUN_UNIQUE_V1}
                      resizeMode="contain"
                      style={[
                        styles.resultImage,
                        {
                          width: resultImageSize,
                          height: resultImageSize,
                        },
                      ]}
                    />

                    <Text
                      style={[
                        styles.resultTitle,
                        {
                          marginTop: isVerySmallScreen ? 2 : 4,
                          fontSize: isVerySmallScreen ? 18 : isCompactResultScreen ? 20 : 24,
                        },
                      ]}
                    >
                      Well Done
                    </Text>

                    <Text
                      style={[
                        styles.resultText,
                        {
                          marginTop: isVerySmallScreen ? 6 : 8,
                          fontSize: isVerySmallScreen ? 12 : 14,
                          lineHeight: isVerySmallScreen ? 18 : isCompactResultScreen ? 20 : 24,
                        },
                      ]}
                    >
                      You completed today’s small quest. Sometimes the smallest actions bring the brightest moments to the day.
                    </Text>

                    <View style={styles.resultStatsRow}>
                      <View style={styles.resultStatBadge}>
                        <Text style={styles.resultStatLabel}>Done</Text>
                        <Text style={styles.resultStatValue}>{completedCount}</Text>
                      </View>
                      <View style={styles.resultStatBadge}>
                        <Text style={styles.resultStatLabel}>Saved</Text>
                        <Text style={styles.resultStatValue}>{savedCombos.length}</Text>
                      </View>
                    </View>
                  </View>

                  <Pressable
                    style={[
                      styles.orangeButton,
                      {
                        width: orangeButtonWidth,
                        height: isVerySmallScreen ? 42 : 46,
                        marginTop: isVerySmallScreen ? 12 : 16,
                      },
                    ]}
                    onPress={handleBackToSparks}
                  >
                    <Text
                      style={[
                        styles.orangeButtonText,
                        {
                          fontSize: isVerySmallScreen ? 15 : 18,
                        },
                      ]}
                    >
                      Back to Sparks
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.orangeButton,
                      {
                        width: orangeButtonWidth,
                        height: isVerySmallScreen ? 42 : 46,
                        marginTop: 8,
                      },
                    ]}
                    onPress={handleShare}
                  >
                    <Text
                      style={[
                        styles.orangeButtonText,
                        {
                          fontSize: isVerySmallScreen ? 15 : 18,
                        },
                      ]}
                    >
                      Share
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.orangeButton,
                      {
                        width: orangeButtonWidth,
                        height: isVerySmallScreen ? 42 : 46,
                        marginTop: 8,
                      },
                    ]}
                    onPress={handleExit}
                  >
                    <Text
                      style={[
                        styles.orangeButtonText,
                        {
                          fontSize: isVerySmallScreen ? 15 : 18,
                        },
                      ]}
                    >
                      Exit
                    </Text>
                  </Pressable>
                </>
              )}

              {step === 'history' && (
                <View
                  style={[
                    styles.panelWrap,
                    {
                      width: listCardWidth,
                      marginTop: 12,
                    },
                  ]}
                >
                  <View style={styles.panelTopRow}>
                    <Text style={styles.panelTitle}>History</Text>
                    <Pressable style={styles.clearMiniButton} onPress={handleClearHistory}>
                      <Text style={styles.clearMiniButtonText}>Clear</Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={historySearch}
                    onChangeText={setHistorySearch}
                    placeholder="Search history"
                    placeholderTextColor="rgba(255,255,255,0.65)"
                    style={styles.searchInput}
                  />

                  {historyFiltered.length === 0 ? (
                    <View style={styles.emptyStateCard}>
                      <Text style={styles.emptyStateTitle}>No history yet</Text>
                      <Text style={styles.emptyStateText}>
                        Complete a spark task and it will appear here.
                      </Text>
                    </View>
                  ) : (
                    historyFiltered.map(item => (
                      <View key={item.id} style={styles.listItemCard}>
                        <View style={styles.listItemHeader}>
                          <Text style={styles.listItemDate}>{formatDate(item.createdAt)}</Text>
                          <Pressable
                            style={styles.shareMiniButton}
                            onPress={() => handleShareCombo(item)}
                          >
                            <Text style={styles.shareMiniButtonText}>Share</Text>
                          </Pressable>
                        </View>

                        <Text style={styles.listItemThought}>{item.thought}</Text>
                        <Text style={styles.listItemSpark}>{item.spark}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}

              {step === 'saved' && (
                <View
                  style={[
                    styles.panelWrap,
                    {
                      width: listCardWidth,
                      marginTop: 12,
                    },
                  ]}
                >
                  <View style={styles.panelTopRow}>
                    <Text style={styles.panelTitle}>Saved</Text>
                    <Pressable style={styles.clearMiniButton} onPress={handleClearSaved}>
                      <Text style={styles.clearMiniButtonText}>Clear</Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={savedSearch}
                    onChangeText={setSavedSearch}
                    placeholder="Search saved"
                    placeholderTextColor="rgba(255,255,255,0.65)"
                    style={styles.searchInput}
                  />

                  {savedFiltered.length === 0 ? (
                    <View style={styles.emptyStateCard}>
                      <Text style={styles.emptyStateTitle}>No saved sparks</Text>
                      <Text style={styles.emptyStateText}>
                        Save a thought and task combination to see it here.
                      </Text>
                    </View>
                  ) : (
                    savedFiltered.map(item => (
                      <View key={item.id} style={styles.listItemCard}>
                        <View style={styles.listItemHeader}>
                          <Text style={styles.listItemDate}>{formatDate(item.createdAt)}</Text>
                          <View style={styles.savedActionsRow}>
                            <Pressable
                              style={styles.shareMiniButton}
                              onPress={() => handleShareCombo(item)}
                            >
                              <Text style={styles.shareMiniButtonText}>Share</Text>
                            </Pressable>

                            <Pressable
                              style={styles.deleteMiniButton}
                              onPress={() => handleDeleteSavedItem(item.id)}
                            >
                              <Text style={styles.deleteMiniButtonText}>Delete</Text>
                            </Pressable>
                          </View>
                        </View>

                        <Text style={styles.listItemThought}>{item.thought}</Text>
                        <Text style={styles.listItemSpark}>{item.spark}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </Animated.View>
          </Animated.View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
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
  topStatsWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  topStatBadge: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(110, 66, 195, 0.95)',
    borderWidth: 1.5,
    borderColor: '#3B0E66',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  topStatLabel: {
    color: '#F7D866',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  topStatValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(72, 30, 128, 0.8)',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  segmentButtonActive: {
    backgroundColor: '#FFB11B',
    borderColor: '#6D240C',
  },
  segmentText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  segmentTextActive: {
    color: '#5A2600',
  },
  exitTopWrap: {
    width: '100%',
    alignItems: 'center',
  },
  topActionRow: {
    width: '100%',
    maxWidth: 230,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  exitTopButton: {
    minWidth: 102,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#A33CFF',
    borderWidth: 1,
    borderColor: '#D5B3FF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    paddingHorizontal: 12,
  },
  exitTopButtonSaved: {
    backgroundColor: '#FFB11B',
    borderColor: '#6D240C',
  },
  exitTopButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sparkImage: {},
  sectionTitle: {
    color: '#F8F3E3',
    fontWeight: '800',
    textAlign: 'center',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  infoCard: {
    backgroundColor: 'rgba(110, 66, 195, 0.95)',
    borderWidth: 1.5,
    borderColor: '#3B0E66',
  },
  infoCardText: {
    color: '#FFF7F8',
    fontWeight: '600',
    textAlign: 'center',
  },
  historyCard: {
    backgroundColor: 'rgba(94, 48, 177, 0.95)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#3B0E66',
  },
  historyTitle: {
    color: '#F7D866',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },
  historyItem: {
    color: '#FFF7F8',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: 4,
  },
  sectionHeader: {
    color: '#F8F3E3',
    fontWeight: '800',
    textAlign: 'center',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  utilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  utilityButton: {
    flex: 1,
    minHeight: 34,
    borderRadius: 10,
    backgroundColor: '#F1E7A8',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  utilityButtonText: {
    color: '#5C2C00',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  thoughtCard: {
    backgroundColor: 'rgba(110, 66, 195, 0.95)',
    borderWidth: 1.5,
    borderColor: '#3B0E66',
  },
  thoughtText: {
    color: '#FFF7F8',
    fontWeight: '600',
    textAlign: 'center',
  },
  taskCard: {
    backgroundColor: 'rgba(125, 77, 212, 0.98)',
    borderWidth: 2,
    borderColor: '#18A0FF',
    alignItems: 'center',
  },
  starIcon: {
    color: '#FFD54A',
  },
  taskText: {
    color: '#FFF8FB',
    fontWeight: '800',
    textAlign: 'center',
  },
  toggleWrap: {
    width: '100%',
    backgroundColor: '#F4B9D6',
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#6A2A95',
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleHint: {
    flex: 1,
    color: '#110C12',
    fontWeight: '700',
    paddingRight: 10,
  },
  toggleTrack: {
    borderRadius: 24,
    backgroundColor: '#D4D4D8',
    borderWidth: 2,
    borderColor: '#5D2A91',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleTrackActive: {
    backgroundColor: '#FFB11B',
  },
  toggleTouch: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  toggleThumb: {
    backgroundColor: '#BCBCC2',
  },
  toggleThumbActive: {
    backgroundColor: '#FFDC5D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleCheck: {
    color: '#6C3400',
    fontWeight: '900',
  },
  resultCard: {
    backgroundColor: '#F1E7A8',
    borderWidth: 2,
    borderColor: '#551C0F',
    alignItems: 'center',
  },
  resultImage: {
    marginTop: -2,
  },
  resultTitle: {
    color: '#B07A1D',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  resultText: {
    color: '#1A120B',
    fontWeight: '700',
    textAlign: 'center',
  },
  resultStatsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  resultStatBadge: {
    minWidth: 88,
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#FFF6D8',
    borderWidth: 1.5,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  resultStatLabel: {
    color: '#7A5115',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultStatValue: {
    color: '#1A120B',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  orangeButton: {
    borderRadius: 12,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  orangeButtonText: {
    color: '#FFF6E4',
    fontWeight: '900',
    textAlign: 'center',
  },
  purpleButton: {
    borderRadius: 12,
    backgroundColor: '#8D1DFF',
    borderWidth: 1.5,
    borderColor: '#E8C0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  purpleButtonText: {
    color: '#FFF6FF',
    fontWeight: '800',
  },
  greenButton: {
    borderRadius: 8,
    backgroundColor: '#9FE11D',
    borderWidth: 1.5,
    borderColor: '#E6FF95',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greenButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  panelWrap: {
    gap: 12,
  },
  panelTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  panelTitle: {
    color: '#FFF7F8',
    fontSize: 22,
    fontWeight: '900',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  clearMiniButton: {
    minWidth: 82,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#D83B22',
    borderWidth: 1.5,
    borderColor: '#7F180B',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  clearMiniButtonText: {
    color: '#FFF6F4',
    fontWeight: '900',
    fontSize: 13,
  },
  searchInput: {
    width: '100%',
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(93, 44, 152, 0.92)',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 14,
  },
  emptyStateCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(110, 66, 195, 0.95)',
    borderWidth: 1.5,
    borderColor: '#3B0E66',
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  emptyStateTitle: {
    color: '#FFF7F8',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyStateText: {
    color: '#F5E9FF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  listItemCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(110, 66, 195, 0.95)',
    borderWidth: 1.5,
    borderColor: '#3B0E66',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  listItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    alignItems: 'center',
  },
  listItemDate: {
    color: '#F7D866',
    fontSize: 12,
    fontWeight: '900',
    flex: 1,
  },
  listItemThought: {
    color: '#FFF7F8',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
    marginTop: 10,
  },
  listItemSpark: {
    color: '#FDE9A7',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginTop: 8,
  },
  shareMiniButton: {
    minWidth: 72,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  shareMiniButtonText: {
    color: '#FFF6E4',
    fontSize: 12,
    fontWeight: '900',
  },
  savedActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  deleteMiniButton: {
    minWidth: 72,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#D83B22',
    borderWidth: 1.5,
    borderColor: '#7F180B',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  deleteMiniButtonText: {
    color: '#FFF6F4',
    fontSize: 12,
    fontWeight: '900',
  },
});