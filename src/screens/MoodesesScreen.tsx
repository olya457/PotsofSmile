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
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { moodStories } from '../data/moodStories';

type ScreenStep = 'grid' | 'list' | 'story';
type MoodId = 'chill' | 'energetic' | 'curious' | 'calm';

type SavedStoryItem = {
  id: string;
  moodId: MoodId;
  moodTitle: string;
  title: string;
  text: string;
};

type ViewedStatsMap = Record<string, number>;

const MOOD_BG_UNIQUE_V1 = require('../assets/random_bg_unique_v1.png');
const MOOD_TITLE_FRAME_UNIQUE_V1 = require('../assets/random_title_frame_unique_v1.png');
const MOOD_CARD_CHILL_UNIQUE_V1 = require('../assets/mood/mood_card_chill_unique_v1.png');
const MOOD_CARD_ENERGETIC_UNIQUE_V1 = require('../assets/mood/mood_card_energetic_unique_v1.png');
const MOOD_CARD_CURIOUS_UNIQUE_V1 = require('../assets/mood/mood_card_curious_unique_v1.png');
const MOOD_CARD_CALM_UNIQUE_V1 = require('../assets/mood/mood_card_calm_unique_v1.png');
const MOOD_STORY_SHARE_UNIQUE_V1 = require('../assets/mood/mood_story_share_unique_v1.png');
const MOOD_STORY_SAVE_UNIQUE_V1 = require('../assets/mood/mood_story_save_unique_v1.png');

const SAVED_MOOD_STORIES_KEY = 'saved_mood_stories_v3';
const LAST_MOOD_KEY = 'last_opened_mood_v2';
const LAST_STORY_KEY = 'last_opened_story_v1';
const VIEWED_STATS_KEY = 'viewed_mood_story_stats_v1';

const moodImageMap: Record<MoodId, any> = {
  chill: MOOD_CARD_CHILL_UNIQUE_V1,
  energetic: MOOD_CARD_ENERGETIC_UNIQUE_V1,
  curious: MOOD_CARD_CURIOUS_UNIQUE_V1,
  calm: MOOD_CARD_CALM_UNIQUE_V1,
};

const moodTitleMap: Record<MoodId, string> = {
  chill: 'Chill',
  energetic: 'Energetic',
  curious: 'Curious',
  calm: 'Calm',
};

export default function MoodScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallScreen = height < 760 || width < 360;
  const isVerySmallScreen = height < 700 || width < 340;

  const [screenStep, setScreenStep] = useState<ScreenStep>('grid');
  const [selectedMoodId, setSelectedMoodId] = useState<MoodId | null>(null);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [savedStories, setSavedStories] = useState<SavedStoryItem[]>([]);
  const [searchValue, setSearchValue] = useState('');
  const [lastMoodId, setLastMoodId] = useState<MoodId | null>(null);
  const [lastStoryId, setLastStoryId] = useState<string | null>(null);
  const [viewedStats, setViewedStats] = useState<ViewedStatsMap>({});
  const [savedOnly, setSavedOnly] = useState(false);

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(18)).current;

  const selectedMood = useMemo(() => {
    return moodStories.find(item => item.id === selectedMoodId) ?? null;
  }, [selectedMoodId]);

  const moodStoriesWithIndex = useMemo(() => {
    if (!selectedMood) return [];
    return selectedMood.stories.map((story, index) => ({
      ...story,
      originalIndex: index,
      storyId: `${selectedMood.id}_${index}`,
    }));
  }, [selectedMood]);

  const filteredStories = useMemo(() => {
    const normalized = searchValue.trim().toLowerCase();

    let base = moodStoriesWithIndex;

    if (savedOnly) {
      const savedIds = new Set(savedStories.map(item => item.id));
      base = base.filter(item => savedIds.has(item.storyId));
    }

    if (!normalized) return base;

    return base.filter(
      item =>
        item.title.toLowerCase().includes(normalized) ||
        item.text.toLowerCase().includes(normalized),
    );
  }, [moodStoriesWithIndex, savedOnly, savedStories, searchValue]);

  const selectedStory =
    selectedMood && selectedStoryIndex !== null
      ? selectedMood.stories[selectedStoryIndex]
      : null;

  const selectedStoryId =
    selectedMood && selectedStoryIndex !== null
      ? `${selectedMood.id}_${selectedStoryIndex}`
      : null;

  const isCurrentStorySaved = selectedStoryId
    ? savedStories.some(item => item.id === selectedStoryId)
    : false;

  const savedCount = savedStories.length;

  const currentMoodSavedCount = useMemo(() => {
    if (!selectedMood) return 0;
    return savedStories.filter(item => item.moodId === selectedMood.id).length;
  }, [savedStories, selectedMood]);

  const viewedTotalCount = useMemo(() => {
    return Object.values(viewedStats).reduce((sum, value) => sum + value, 0);
  }, [viewedStats]);

  const titleFrameWidth = useMemo(() => {
    if (width < 340) return 228;
    if (width < 390) return 248;
    return 278;
  }, [width]);

  const titleFrameHeight = useMemo(() => {
    if (width < 340) return 68;
    if (width < 390) return 74;
    return 82;
  }, [width]);

  const gridCardWidth = useMemo(() => {
    if (width < 340) return 98;
    if (width < 390) return 108;
    return 118;
  }, [width]);

  const gridImageSize = useMemo(() => {
    if (width < 340) return 76;
    if (width < 390) return 88;
    return 98;
  }, [width]);

  const listCardWidth = useMemo(() => {
    if (width < 340) return width * 0.9;
    if (width < 390) return width * 0.86;
    return width * 0.82;
  }, [width]);

  const storyCardWidth = useMemo(() => {
    if (width < 340) return width * 0.91;
    if (width < 390) return width * 0.87;
    return width * 0.83;
  }, [width]);

  const storyTitleSize = useMemo(() => {
    if (width < 340) return 17;
    if (width < 390) return 19;
    return 21;
  }, [width]);

  const iconBtnSize = useMemo(() => {
    if (width < 340) return 34;
    if (width < 390) return 38;
    return 42;
  }, [width]);

  const actionButtonHeight = isVerySmallScreen ? 30 : 32;

  const actionButtonWidth = useMemo(() => {
    if (width < 340) return 78;
    if (width < 390) return 84;
    return 90;
  }, [width]);

  const bottomPadding = useMemo(() => {
    const extra =
      screenStep === 'story'
        ? isVerySmallScreen
          ? 120
          : 150
        : screenStep === 'list'
        ? isVerySmallScreen
          ? 96
          : 120
        : isVerySmallScreen
        ? 72
        : 92;

    return extra + insets.bottom;
  }, [insets.bottom, isVerySmallScreen, screenStep]);

  const selectedStoryPosition = useMemo(() => {
    if (!selectedStoryId) return -1;
    return filteredStories.findIndex(item => item.storyId === selectedStoryId);
  }, [filteredStories, selectedStoryId]);

  const previousFilteredStory = useMemo(() => {
    if (selectedStoryPosition <= 0) return null;
    return filteredStories[selectedStoryPosition - 1] ?? null;
  }, [filteredStories, selectedStoryPosition]);

  const nextFilteredStory = useMemo(() => {
    if (selectedStoryPosition < 0 || selectedStoryPosition >= filteredStories.length - 1) return null;
    return filteredStories[selectedStoryPosition + 1] ?? null;
  }, [filteredStories, selectedStoryPosition]);

  const runScreenAnimation = useCallback(() => {
    fade.setValue(0);
    scale.setValue(0.96);
    translateY.setValue(14);
    contentOpacity.setValue(0);
    contentTranslateY.setValue(18);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 13,
        bounciness: 6,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(70),
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslateY, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, [contentOpacity, contentTranslateY, fade, scale, translateY]);

  const persistLastMood = useCallback(async (moodId: MoodId) => {
    try {
      await AsyncStorage.setItem(LAST_MOOD_KEY, moodId);
      setLastMoodId(moodId);
    } catch {}
  }, []);

  const persistLastStory = useCallback(async (storyId: string | null) => {
    try {
      if (storyId) {
        await AsyncStorage.setItem(LAST_STORY_KEY, storyId);
        setLastStoryId(storyId);
      } else {
        await AsyncStorage.removeItem(LAST_STORY_KEY);
        setLastStoryId(null);
      }
    } catch {}
  }, []);

  const persistViewedStats = useCallback(async (stats: ViewedStatsMap) => {
    try {
      await AsyncStorage.setItem(VIEWED_STATS_KEY, JSON.stringify(stats));
    } catch {}
  }, []);

  const loadSavedStories = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_MOOD_STORIES_KEY);
      const parsed: SavedStoryItem[] = raw ? JSON.parse(raw) : [];
      setSavedStories(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedStories([]);
    }
  }, []);

  const loadLastMood = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(LAST_MOOD_KEY);
      if (raw === 'chill' || raw === 'energetic' || raw === 'curious' || raw === 'calm') {
        setLastMoodId(raw);
      } else {
        setLastMoodId(null);
      }
    } catch {
      setLastMoodId(null);
    }
  }, []);

  const loadLastStory = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(LAST_STORY_KEY);
      setLastStoryId(raw || null);
    } catch {
      setLastStoryId(null);
    }
  }, []);

  const loadViewedStats = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(VIEWED_STATS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      setViewedStats(parsed && typeof parsed === 'object' ? parsed : {});
    } catch {
      setViewedStats({});
    }
  }, []);

  const resetScreen = useCallback(() => {
    setScreenStep('grid');
    setSelectedMoodId(null);
    setSelectedStoryIndex(null);
    setSearchValue('');
    setSavedOnly(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSavedStories();
      loadLastMood();
      loadLastStory();
      loadViewedStats();
      resetScreen();
    }, [loadLastMood, loadLastStory, loadSavedStories, loadViewedStats, resetScreen]),
  );

  useEffect(() => {
    runScreenAnimation();
  }, [screenStep, selectedMoodId, selectedStoryIndex, savedOnly, runScreenAnimation]);

  const markStoryViewed = useCallback(
    async (storyId: string) => {
      const nextStats = {
        ...viewedStats,
        [storyId]: (viewedStats[storyId] ?? 0) + 1,
      };
      setViewedStats(nextStats);
      await persistViewedStats(nextStats);
      await persistLastStory(storyId);
    },
    [persistLastStory, persistViewedStats, viewedStats],
  );

  const handleOpenMood = useCallback(
    (moodId: MoodId) => {
      setSelectedMoodId(moodId);
      setSelectedStoryIndex(null);
      setSearchValue('');
      setSavedOnly(false);
      setScreenStep('list');
      persistLastMood(moodId);
    },
    [persistLastMood],
  );

  const handleOpenStory = useCallback(
    async (index: number) => {
      if (!selectedMood) return;
      const storyId = `${selectedMood.id}_${index}`;
      setSelectedStoryIndex(index);
      setScreenStep('story');
      await markStoryViewed(storyId);
    },
    [markStoryViewed, selectedMood],
  );

  const handleOpenStoryById = useCallback(
    async (storyId: string) => {
      const [moodId, rawIndex] = storyId.split('_');
      const parsedIndex = Number(rawIndex);
      if (
        (moodId === 'chill' || moodId === 'energetic' || moodId === 'curious' || moodId === 'calm') &&
        Number.isFinite(parsedIndex)
      ) {
        setSelectedMoodId(moodId);
        setSelectedStoryIndex(parsedIndex);
        setSearchValue('');
        setSavedOnly(false);
        setScreenStep('story');
        await persistLastMood(moodId);
        await markStoryViewed(storyId);
      }
    },
    [markStoryViewed, persistLastMood],
  );

  const handleOpenRandomStory = useCallback(async () => {
    if (!selectedMood) return;
    const pool = filteredStories.length > 0 ? filteredStories : moodStoriesWithIndex;
    if (pool.length === 0) return;

    const currentId = selectedStoryId;
    const withoutCurrent = pool.filter(item => item.storyId !== currentId);
    const source = withoutCurrent.length > 0 ? withoutCurrent : pool;
    const randomItem = source[Math.floor(Math.random() * source.length)];
    await handleOpenStory(randomItem.originalIndex);
  }, [filteredStories, handleOpenStory, moodStoriesWithIndex, selectedMood, selectedStoryId]);

  const handleContinueLastMood = useCallback(() => {
    if (!lastMoodId) return;
    handleOpenMood(lastMoodId);
  }, [handleOpenMood, lastMoodId]);

  const handleContinueLastStory = useCallback(async () => {
    if (!lastStoryId) return;
    await handleOpenStoryById(lastStoryId);
  }, [handleOpenStoryById, lastStoryId]);

  const handleBack = useCallback(() => {
    if (screenStep === 'story') {
      setScreenStep('list');
      setSelectedStoryIndex(null);
      return;
    }

    if (screenStep === 'list') {
      setScreenStep('grid');
      setSelectedMoodId(null);
      setSelectedStoryIndex(null);
      setSearchValue('');
      setSavedOnly(false);
      return;
    }

    resetScreen();
  }, [resetScreen, screenStep]);

  const handleExit = useCallback(() => {
    resetScreen();
  }, [resetScreen]);

  const handleShare = useCallback(async () => {
    if (!selectedMood || !selectedStory) return;

    try {
      await Share.share({
        message: `${selectedMood.title}\n\n${selectedStory.title}\n\n${selectedStory.text}`,
      });
    } catch {}
  }, [selectedMood, selectedStory]);

  const handleSave = useCallback(async () => {
    if (!selectedMood || !selectedStory || selectedStoryIndex === null) return;

    const storyId = `${selectedMood.id}_${selectedStoryIndex}`;

    const storyToSave: SavedStoryItem = {
      id: storyId,
      moodId: selectedMood.id,
      moodTitle: selectedMood.title,
      title: selectedStory.title,
      text: selectedStory.text,
    };

    try {
      const raw = await AsyncStorage.getItem(SAVED_MOOD_STORIES_KEY);
      const parsed: SavedStoryItem[] = raw ? JSON.parse(raw) : [];
      const safeParsed = Array.isArray(parsed) ? parsed : [];
      const exists = safeParsed.some(item => item.id === storyId);

      const updated = exists
        ? safeParsed.filter(item => item.id !== storyId)
        : [...safeParsed, storyToSave];

      await AsyncStorage.setItem(SAVED_MOOD_STORIES_KEY, JSON.stringify(updated));
      setSavedStories(updated);
    } catch {
      Alert.alert('Error', 'Unable to update saved stories.');
    }
  }, [selectedMood, selectedStory, selectedStoryIndex]);

  const handleClearSearch = useCallback(() => {
    setSearchValue('');
  }, []);

  const handleToggleSavedOnly = useCallback(() => {
    setSavedOnly(prev => !prev);
  }, []);

  const handleOpenPrevStory = useCallback(async () => {
    if (!previousFilteredStory) return;
    await handleOpenStory(previousFilteredStory.originalIndex);
  }, [handleOpenStory, previousFilteredStory]);

  const handleOpenNextStory = useCallback(async () => {
    if (!nextFilteredStory) return;
    await handleOpenStory(nextFilteredStory.originalIndex);
  }, [handleOpenStory, nextFilteredStory]);

  const handleRestoreLastPlace = useCallback(async () => {
    if (lastStoryId) {
      await handleOpenStoryById(lastStoryId);
      return;
    }

    if (lastMoodId) {
      handleOpenMood(lastMoodId);
    }
  }, [handleOpenMood, handleOpenStoryById, lastMoodId, lastStoryId]);

  return (
    <ImageBackground source={MOOD_BG_UNIQUE_V1} style={styles.bg} resizeMode="cover">
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: isVerySmallScreen ? 6 : 10,
              paddingBottom: bottomPadding,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.animatedRoot,
              {
                opacity: fade,
                transform: [{ scale }, { translateY }],
              },
            ]}
          >
            <View
              style={[
                styles.titleWrap,
                {
                  width: titleFrameWidth,
                  height: titleFrameHeight,
                  marginTop: isVerySmallScreen ? 2 : 6,
                },
              ]}
            >
              <Image
                source={MOOD_TITLE_FRAME_UNIQUE_V1}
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
                {screenStep === 'grid'
                  ? 'Mood Pick'
                  : screenStep === 'list'
                  ? selectedMood?.title ?? 'Mood Pick'
                  : selectedStory?.title ?? selectedMood?.title ?? 'Mood Pick'}
              </Text>
            </View>

            <View
              style={[
                styles.headerPanel,
                {
                  width: Math.min(width * 0.92, 360),
                  marginTop: 8,
                  paddingHorizontal: isVerySmallScreen ? 10 : 12,
                  paddingVertical: isVerySmallScreen ? 8 : 10,
                },
              ]}
            >
              <View style={styles.headerTopRow}>
                <Pressable
                  style={[
                    styles.headerButton,
                    {
                      width: actionButtonWidth,
                      height: actionButtonHeight,
                    },
                  ]}
                  onPress={screenStep === 'grid' ? handleExit : handleBack}
                >
                  <Text style={styles.headerButtonText}>
                    {screenStep === 'grid' ? 'Reset' : 'Back'}
                  </Text>
                </Pressable>

                <View style={styles.counterBadge}>
                  <Text style={styles.counterBadgeText}>Saved {savedCount}</Text>
                </View>

                <Pressable
                  style={[
                    styles.headerButton,
                    {
                      width: actionButtonWidth,
                      height: actionButtonHeight,
                    },
                  ]}
                  onPress={handleExit}
                >
                  <Text style={styles.headerButtonText}>Exit</Text>
                </Pressable>
              </View>

              {screenStep === 'grid' && (
                <View style={styles.gridQuickActions}>
                  {!!lastMoodId && (
                    <Pressable style={styles.continueButton} onPress={handleContinueLastMood}>
                      <Text style={styles.continueButtonText}>Continue last mood</Text>
                    </Pressable>
                  )}

                  {!!(lastMoodId || lastStoryId) && (
                    <Pressable style={styles.continueButtonSecondary} onPress={handleRestoreLastPlace}>
                      <Text style={styles.continueButtonSecondaryText}>Restore last place</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {screenStep === 'list' && selectedMood && (
                <View style={styles.moodInfoRow}>
                  <View style={styles.counterBadgeSmall}>
                    <Text style={styles.counterBadgeSmallText}>
                      Stories {selectedMood.stories.length}
                    </Text>
                  </View>
                  <View style={styles.counterBadgeSmall}>
                    <Text style={styles.counterBadgeSmallText}>
                      Saved {currentMoodSavedCount}
                    </Text>
                  </View>
                  <View style={styles.counterBadgeSmall}>
                    <Text style={styles.counterBadgeSmallText}>
                      Viewed {moodStoriesWithIndex.reduce((sum, item) => sum + (viewedStats[item.storyId] ?? 0), 0)}
                    </Text>
                  </View>
                </View>
              )}

              {screenStep === 'grid' && (
                <View style={styles.moodInfoRow}>
                  <View style={styles.counterBadgeSmall}>
                    <Text style={styles.counterBadgeSmallText}>Viewed {viewedTotalCount}</Text>
                  </View>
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
              {screenStep === 'grid' && (
                <View
                  style={[
                    styles.gridWrap,
                    {
                      marginTop: isVerySmallScreen ? 10 : 16,
                      rowGap: isVerySmallScreen ? 14 : 18,
                      columnGap: isVerySmallScreen ? 14 : 18,
                    },
                  ]}
                >
                  {moodStories.map(item => {
                    const moodSavedCount = savedStories.filter(saved => saved.moodId === item.id).length;
                    const moodViewedCount = item.stories.reduce(
                      (sum, _, index) => sum + (viewedStats[`${item.id}_${index}`] ?? 0),
                      0,
                    );

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.gridCardWrap,
                          {
                            width: gridCardWidth,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.gridCard,
                            {
                              minHeight: isVerySmallScreen ? 152 : 172,
                              borderRadius: isVerySmallScreen ? 10 : 12,
                              paddingBottom: 10,
                            },
                          ]}
                        >
                          <Image
                            source={moodImageMap[item.id]}
                            resizeMode="contain"
                            style={{
                              width: gridImageSize,
                              height: gridImageSize,
                              marginTop: isVerySmallScreen ? 8 : 10,
                            }}
                          />

                          <Text
                            style={[
                              styles.gridCardTitle,
                              {
                                marginTop: isVerySmallScreen ? 6 : 8,
                                fontSize: isVerySmallScreen ? 15 : 17,
                              },
                            ]}
                          >
                            {item.title}
                          </Text>

                          <Text style={styles.gridCardMeta}>
                            {item.stories.length} stories
                          </Text>

                          <Text style={styles.gridCardMeta}>
                            {moodSavedCount} saved
                          </Text>

                          <Text style={styles.gridCardMeta}>
                            {moodViewedCount} viewed
                          </Text>
                        </View>

                        <Pressable
                          style={[
                            styles.primaryButton,
                            {
                              width: actionButtonWidth,
                              height: actionButtonHeight,
                              marginTop: 8,
                            },
                          ]}
                          onPress={() => handleOpenMood(item.id)}
                        >
                          <Text style={styles.primaryButtonText}>Open</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}

              {screenStep === 'list' && selectedMood && (
                <View
                  style={[
                    styles.listWrap,
                    {
                      width: listCardWidth,
                      marginTop: isVerySmallScreen ? 10 : 14,
                    },
                  ]}
                >
                  <View style={styles.searchWrap}>
                    <TextInput
                      value={searchValue}
                      onChangeText={setSearchValue}
                      placeholder="Search stories"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      style={[
                        styles.searchInput,
                        {
                          fontSize: isVerySmallScreen ? 12 : 13,
                          height: isVerySmallScreen ? 38 : 42,
                        },
                      ]}
                    />

                    <Pressable style={styles.randomButton} onPress={handleOpenRandomStory}>
                      <Text style={styles.randomButtonText}>Random</Text>
                    </Pressable>
                  </View>

                  <View style={styles.listToolbar}>
                    <Pressable
                      style={[styles.filterChip, savedOnly ? styles.filterChipActive : null]}
                      onPress={handleToggleSavedOnly}
                    >
                      <Text style={[styles.filterChipText, savedOnly ? styles.filterChipTextActive : null]}>
                        Saved only
                      </Text>
                    </Pressable>

                    {!!searchValue && (
                      <Pressable style={styles.filterChip} onPress={handleClearSearch}>
                        <Text style={styles.filterChipText}>Clear search</Text>
                      </Pressable>
                    )}
                  </View>

                  {filteredStories.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Text
                        style={[
                          styles.emptyCardTitle,
                          {
                            fontSize: isVerySmallScreen ? 16 : 17,
                          },
                        ]}
                      >
                        No stories found
                      </Text>
                      <Text
                        style={[
                          styles.emptyCardText,
                          {
                            fontSize: isVerySmallScreen ? 12 : 13,
                          },
                        ]}
                      >
                        Try another word, disable Saved only, or open a random story.
                      </Text>
                    </View>
                  ) : (
                    filteredStories.map(story => {
                      const isSaved = savedStories.some(item => item.id === story.storyId);
                      const viewedCount = viewedStats[story.storyId] ?? 0;

                      return (
                        <View
                          key={story.storyId}
                          style={[
                            styles.listCard,
                            {
                              paddingHorizontal: isVerySmallScreen ? 12 : 16,
                              paddingVertical: isVerySmallScreen ? 12 : 14,
                              marginBottom: 12,
                              borderRadius: isVerySmallScreen ? 12 : 14,
                            },
                          ]}
                        >
                          <View style={styles.listCardHeader}>
                            <Text
                              style={[
                                styles.listCardTitle,
                                {
                                  fontSize: isVerySmallScreen ? 15 : 17,
                                },
                              ]}
                            >
                              {story.title}
                            </Text>

                            <View style={styles.listBadgesRow}>
                              {isSaved && (
                                <View style={styles.savedMiniBadge}>
                                  <Text style={styles.savedMiniBadgeText}>Saved</Text>
                                </View>
                              )}

                              {viewedCount > 0 && (
                                <View style={styles.viewedMiniBadge}>
                                  <Text style={styles.viewedMiniBadgeText}>Viewed {viewedCount}</Text>
                                </View>
                              )}
                            </View>
                          </View>

                          <Text
                            style={[
                              styles.listCardPreview,
                              {
                                fontSize: isVerySmallScreen ? 12 : 13,
                                lineHeight: isVerySmallScreen ? 18 : 20,
                                marginTop: 8,
                              },
                            ]}
                            numberOfLines={4}
                          >
                            {story.text}
                          </Text>

                          <Pressable
                            style={[
                              styles.primaryButton,
                              {
                                width: actionButtonWidth,
                                height: actionButtonHeight,
                                marginTop: 12,
                                alignSelf: 'center',
                              },
                            ]}
                            onPress={() => handleOpenStory(story.originalIndex)}
                          >
                            <Text style={styles.primaryButtonText}>Open</Text>
                          </Pressable>
                        </View>
                      );
                    })
                  )}
                </View>
              )}

              {screenStep === 'story' && selectedStory && selectedMood && (
                <View
                  style={[
                    styles.storyWrap,
                    {
                      width: storyCardWidth,
                      marginTop: isVerySmallScreen ? 8 : 12,
                    },
                  ]}
                >
                  <View style={styles.storyActionsRow}>
                    <Pressable
                      style={[
                        styles.iconActionButton,
                        {
                          width: iconBtnSize,
                          height: iconBtnSize,
                          borderRadius: 8,
                        },
                      ]}
                      onPress={handleShare}
                    >
                      <Image
                        source={MOOD_STORY_SHARE_UNIQUE_V1}
                        resizeMode="contain"
                        style={styles.iconImage}
                      />
                    </Pressable>

                    <Text
                      style={[
                        styles.storyTitle,
                        {
                          fontSize: storyTitleSize,
                          paddingHorizontal: 10,
                        },
                      ]}
                      numberOfLines={2}
                    >
                      {selectedStory.title}
                    </Text>

                    <Pressable
                      style={[
                        styles.iconActionButton,
                        isCurrentStorySaved ? styles.iconActionButtonSaved : null,
                        {
                          width: iconBtnSize,
                          height: iconBtnSize,
                          borderRadius: 8,
                        },
                      ]}
                      onPress={handleSave}
                    >
                      <Image
                        source={MOOD_STORY_SAVE_UNIQUE_V1}
                        resizeMode="contain"
                        style={[
                          styles.iconImage,
                          isCurrentStorySaved ? styles.savedIconActive : null,
                        ]}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.storyMetaRow}>
                    <View style={styles.storyMetaBadge}>
                      <Text style={styles.storyMetaBadgeText}>{selectedMood.title}</Text>
                    </View>

                    <View style={styles.storyMetaBadge}>
                      <Text style={styles.storyMetaBadgeText}>
                        {isCurrentStorySaved ? 'Saved' : 'Not saved'}
                      </Text>
                    </View>

                    <View style={styles.storyMetaBadge}>
                      <Text style={styles.storyMetaBadgeText}>
                        Viewed {selectedStoryId ? viewedStats[selectedStoryId] ?? 0 : 0}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.storyCard,
                      {
                        paddingHorizontal: isVerySmallScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 14 : 18,
                        borderRadius: isVerySmallScreen ? 18 : 22,
                        marginTop: 10,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.storyText,
                        {
                          fontSize: isVerySmallScreen ? 12 : 13,
                          lineHeight: isVerySmallScreen ? 19 : 21,
                        },
                      ]}
                    >
                      {selectedStory.text}
                    </Text>
                  </View>

                  <View style={styles.bottomStoryButtons}>
                    <Pressable
                      style={[
                        styles.secondaryButton,
                        !previousFilteredStory ? styles.secondaryButtonDisabled : null,
                      ]}
                      onPress={handleOpenPrevStory}
                      disabled={!previousFilteredStory}
                    >
                      <Text style={styles.secondaryButtonText}>Prev</Text>
                    </Pressable>

                    <Pressable style={styles.secondaryButton} onPress={handleBack}>
                      <Text style={styles.secondaryButtonText}>Back</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.secondaryButton,
                        !nextFilteredStory ? styles.secondaryButtonDisabled : null,
                      ]}
                      onPress={handleOpenNextStory}
                      disabled={!nextFilteredStory}
                    >
                      <Text style={styles.secondaryButtonText}>Next</Text>
                    </Pressable>
                  </View>

                  <Pressable style={styles.randomStoryLargeButton} onPress={handleOpenRandomStory}>
                    <Text style={styles.randomStoryLargeButtonText}>Random story</Text>
                  </Pressable>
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
  animatedRoot: {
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
  headerPanel: {
    backgroundColor: 'rgba(92, 32, 155, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(213, 179, 255, 0.8)',
    borderRadius: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: {
    borderRadius: 8,
    backgroundColor: '#A33CFF',
    borderWidth: 1,
    borderColor: '#D5B3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  counterBadge: {
    minWidth: 88,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FFCF43',
    borderWidth: 1,
    borderColor: '#7D3C00',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  counterBadgeText: {
    color: '#572100',
    fontSize: 12,
    fontWeight: '900',
  },
  gridQuickActions: {
    marginTop: 10,
    gap: 8,
    alignItems: 'center',
  },
  continueButton: {
    alignSelf: 'center',
    minWidth: 170,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  continueButtonText: {
    color: '#FFF6E4',
    fontSize: 13,
    fontWeight: '900',
  },
  continueButtonSecondary: {
    alignSelf: 'center',
    minWidth: 170,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#7B48D2',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  continueButtonSecondaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  moodInfoRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  counterBadgeSmall: {
    minWidth: 82,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 207, 67, 0.96)',
    borderWidth: 1,
    borderColor: '#7D3C00',
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBadgeSmallText: {
    color: '#572100',
    fontSize: 11,
    fontWeight: '900',
  },
  gridWrap: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  gridCardWrap: {
    alignItems: 'center',
  },
  gridCard: {
    width: '100%',
    backgroundColor: 'rgba(143, 44, 245, 0.94)',
    borderWidth: 1.5,
    borderColor: '#5B178B',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  gridCardTitle: {
    color: '#FFF6EA',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#5E1A8A',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
    paddingHorizontal: 6,
  },
  gridCardMeta: {
    color: '#F8E7FF',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 3,
  },
  primaryButton: {
    borderRadius: 10,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  primaryButtonText: {
    color: '#FFF6E4',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  listWrap: {
    alignItems: 'center',
  },
  searchWrap: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'rgba(123, 72, 210, 0.9)',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    borderRadius: 12,
    color: '#FFFFFF',
    paddingHorizontal: 14,
    fontWeight: '700',
  },
  randomButton: {
    marginLeft: 10,
    minWidth: 82,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  randomButtonText: {
    color: '#FFF6E4',
    fontSize: 12,
    fontWeight: '900',
  },
  listToolbar: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(123, 72, 210, 0.9)',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  filterChipActive: {
    backgroundColor: '#FFD63F',
    borderColor: '#8B1D1D',
  },
  filterChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  filterChipTextActive: {
    color: '#7A0B0B',
  },
  emptyCard: {
    width: '100%',
    backgroundColor: 'rgba(123, 72, 210, 0.97)',
    borderWidth: 1.5,
    borderColor: '#4D1889',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  emptyCardTitle: {
    color: '#FFF7F0',
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyCardText: {
    color: '#FFF6F8',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
  listCard: {
    width: '100%',
    backgroundColor: 'rgba(123, 72, 210, 0.97)',
    borderWidth: 1.5,
    borderColor: '#4D1889',
  },
  listCardHeader: {
    width: '100%',
    alignItems: 'center',
  },
  listCardTitle: {
    color: '#FFF7F0',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#4A1169',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
    paddingHorizontal: 4,
  },
  listBadgesRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  savedMiniBadge: {
    minWidth: 58,
    height: 22,
    borderRadius: 8,
    backgroundColor: '#FFD63F',
    borderWidth: 1,
    borderColor: '#8B1D1D',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  savedMiniBadgeText: {
    color: '#7A0B0B',
    fontSize: 11,
    fontWeight: '900',
  },
  viewedMiniBadge: {
    minWidth: 72,
    height: 22,
    borderRadius: 8,
    backgroundColor: '#B8F0FF',
    borderWidth: 1,
    borderColor: '#1D6291',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  viewedMiniBadgeText: {
    color: '#0B4167',
    fontSize: 11,
    fontWeight: '900',
  },
  listCardPreview: {
    color: '#FFF6F8',
    fontWeight: '600',
    textAlign: 'center',
  },
  storyWrap: {
    alignItems: 'center',
  },
  storyActionsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconActionButton: {
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconActionButtonSaved: {
    backgroundColor: '#FFD63F',
    borderColor: '#8B1D1D',
  },
  iconImage: {
    width: '48%',
    height: '48%',
  },
  savedIconActive: {
    tintColor: '#B40000',
  },
  storyTitle: {
    flex: 1,
    color: '#F8F3E3',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  storyMetaRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  storyMetaBadge: {
    minHeight: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 207, 67, 0.96)',
    borderWidth: 1,
    borderColor: '#7D3C00',
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyMetaBadgeText: {
    color: '#572100',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  storyCard: {
    width: '100%',
    backgroundColor: '#FFF5E9',
  },
  storyText: {
    color: '#1B120F',
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomStoryButtons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
  },
  secondaryButton: {
    minWidth: 96,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#A33CFF',
    borderWidth: 1,
    borderColor: '#D5B3FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  secondaryButtonDisabled: {
    opacity: 0.45,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  randomStoryLargeButton: {
    marginTop: 12,
    minWidth: 150,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FF9D05',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  randomStoryLargeButtonText: {
    color: '#FFF6E4',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
});