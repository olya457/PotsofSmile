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
  useWindowDimensions,
  Modal,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type MatchNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Match'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const MATCH_BG_UNIQUE_V1 = require('../assets/match_bg_unique_v1.png');
const MATCH_TITLE_FRAME_UNIQUE_V1 = require('../assets/random_title_frame_unique_v1.png');
const MATCH_INTRO_IMAGE_UNIQUE_V1 = require('../assets/match_intro_image_unique_v1.png');

const BEST_SCORE_STORAGE_KEY = 'emotion_match_best_score_v2';
const BEST_TIME_STORAGE_KEY = 'emotion_match_best_time_v2';

function formatSeconds(total: number | null) {
  if (total === null || !Number.isFinite(total)) return '--:--';
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function MatchScreen() {
  const navigation = useNavigation<MatchNavigationProp>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [rulesVisible, setRulesVisible] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [bestTime, setBestTime] = useState<number | null>(null);

  const isSmallScreen = height < 760 || width < 360;
  const isVerySmallScreen = height < 700 || width < 340;

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(22)).current;
  const heroFloat = useRef(new Animated.Value(0)).current;
  const heroGlow = useRef(new Animated.Value(0.85)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const rulesScale = useRef(new Animated.Value(0.92)).current;
  const rulesOpacity = useRef(new Animated.Value(0)).current;
  const tipsOpacity = useRef(new Animated.Value(0)).current;
  const tipsTranslateY = useRef(new Animated.Value(18)).current;

  const startLockRef = useRef(false);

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

  const heroImageWidth = useMemo(() => {
    if (width < 340) return 150;
    if (width < 390) return 174;
    return 206;
  }, [width]);

  const introCardWidth = useMemo(() => {
    if (width < 340) return width * 0.88;
    if (width < 390) return width * 0.84;
    return Math.min(width * 0.8, 336);
  }, [width]);

  const buttonWidth = useMemo(() => {
    if (width < 340) return 138;
    if (width < 390) return 150;
    return 164;
  }, [width]);

  const secondaryButtonWidth = useMemo(() => {
    if (width < 340) return 96;
    if (width < 390) return 106;
    return 114;
  }, [width]);

  const bottomPadding = useMemo(() => {
    return Math.max(insets.bottom + 74, 92);
  }, [insets.bottom]);

  const hasStats = bestScore !== null || bestTime !== null;

  const loadStats = useCallback(async () => {
    try {
      const [scoreRaw, timeRaw] = await Promise.all([
        AsyncStorage.getItem(BEST_SCORE_STORAGE_KEY),
        AsyncStorage.getItem(BEST_TIME_STORAGE_KEY),
      ]);

      const parsedScore = scoreRaw ? Number(scoreRaw) : null;
      const parsedTime = timeRaw ? Number(timeRaw) : null;

      setBestScore(Number.isFinite(parsedScore) ? parsedScore : null);
      setBestTime(Number.isFinite(parsedTime) ? parsedTime : null);
    } catch {
      setBestScore(null);
      setBestTime(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  useEffect(() => {
    fade.setValue(0);
    scale.setValue(0.94);
    translateY.setValue(18);
    contentOpacity.setValue(0);
    contentTranslateY.setValue(22);
    tipsOpacity.setValue(0);
    tipsTranslateY.setValue(18);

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
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(tipsOpacity, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tipsTranslateY, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, {
          toValue: -8,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(heroFloat, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroGlow, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(heroGlow, {
          toValue: 0.85,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    floatLoop.start();
    glowLoop.start();

    return () => {
      floatLoop.stop();
      glowLoop.stop();
    };
  }, [
    contentOpacity,
    contentTranslateY,
    fade,
    heroFloat,
    heroGlow,
    scale,
    tipsOpacity,
    tipsTranslateY,
    translateY,
  ]);

  useEffect(() => {
    if (rulesVisible) {
      rulesOpacity.setValue(0);
      rulesScale.setValue(0.92);
      Animated.parallel([
        Animated.timing(rulesOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(rulesScale, {
          toValue: 1,
          speed: 13,
          bounciness: 6,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [rulesOpacity, rulesScale, rulesVisible]);

  const pressMainButtonIn = useCallback(() => {
    Animated.spring(buttonScale, {
      toValue: 0.96,
      speed: 20,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  }, [buttonScale]);

  const pressMainButtonOut = useCallback(() => {
    Animated.spring(buttonScale, {
      toValue: 1,
      speed: 20,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  }, [buttonScale]);

  const navigateToGame = useCallback(() => {
    if (startLockRef.current) return;
    startLockRef.current = true;
    setIsStarting(true);

    Animated.sequence([
      Animated.spring(buttonScale, {
        toValue: 0.95,
        speed: 22,
        bounciness: 4,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        speed: 22,
        bounciness: 5,
        useNativeDriver: true,
      }),
    ]).start(() => {
      navigation.navigate('MatchPlay');
      setTimeout(() => {
        setIsStarting(false);
        startLockRef.current = false;
      }, 500);
    });
  }, [buttonScale, navigation]);

  const handleStart = useCallback(() => {
    navigateToGame();
  }, [navigateToGame]);

  const handleQuickStart = useCallback(() => {
    navigateToGame();
  }, [navigateToGame]);

  const handleOpenRules = useCallback(() => {
    setRulesVisible(true);
  }, []);

  const handleCloseRules = useCallback(() => {
    setRulesVisible(false);
  }, []);

  return (
    <ImageBackground source={MATCH_BG_UNIQUE_V1} style={styles.bg} resizeMode="cover">
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top * 0.18, 4),
              paddingBottom: bottomPadding,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.container,
              {
                opacity: fade,
                transform: [{ scale }, { translateY }],
              },
            ]}
          >
            <View style={styles.topBar}>
              <Pressable style={styles.topChip} onPress={handleOpenRules}>
                <Text style={styles.topChipText}>Rules</Text>
              </Pressable>

              {hasStats && (
                <View style={styles.topStatsChip}>
                  <Text style={styles.topStatsChipText}>
                    Best {bestScore ?? '--'} / {formatSeconds(bestTime)}
                  </Text>
                </View>
              )}
            </View>

            <View
              style={[
                styles.titleWrap,
                {
                  width: titleFrameWidth,
                  height: titleFrameHeight,
                  marginTop: isVerySmallScreen ? 10 : 18,
                },
              ]}
            >
              <Image source={MATCH_TITLE_FRAME_UNIQUE_V1} resizeMode="contain" style={styles.titleFrame} />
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

            <Animated.View
              style={[
                styles.contentWrap,
                {
                  opacity: contentOpacity,
                  transform: [{ translateY: contentTranslateY }],
                },
              ]}
            >
              <Animated.View
                style={{
                  opacity: heroGlow,
                  transform: [{ translateY: heroFloat }],
                }}
              >
                <Image
                  source={MATCH_INTRO_IMAGE_UNIQUE_V1}
                  resizeMode="contain"
                  style={{
                    width: heroImageWidth,
                    height: heroImageWidth,
                    marginTop: isVerySmallScreen ? 18 : 28,
                  }}
                />
              </Animated.View>

              <View style={[styles.badgesRow, { marginTop: isVerySmallScreen ? 12 : 16 }]}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Pairs</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Memory</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Focus</Text>
                </View>
              </View>

              <View
                style={[
                  styles.introCard,
                  {
                    width: introCardWidth,
                    marginTop: isVerySmallScreen ? 14 : 18,
                    paddingHorizontal: isVerySmallScreen ? 14 : 16,
                    paddingVertical: isVerySmallScreen ? 12 : 14,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.introTitle,
                    {
                      fontSize: isVerySmallScreen ? 15 : 16,
                    },
                  ]}
                >
                  Match the emotions
                </Text>

                <Text
                  style={[
                    styles.introText,
                    {
                      marginTop: 8,
                      fontSize: isVerySmallScreen ? 13 : 15,
                      lineHeight: isVerySmallScreen ? 20 : 24,
                    },
                  ]}
                >
                  Open two cards at a time, remember their positions, and clear the entire board by finding every matching pair.
                </Text>
              </View>

              <Animated.View
                style={[
                  styles.tipsPanel,
                  {
                    width: introCardWidth,
                    marginTop: 10,
                    opacity: tipsOpacity,
                    transform: [{ translateY: tipsTranslateY }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.tipCard,
                    {
                      paddingHorizontal: isVerySmallScreen ? 12 : 14,
                      paddingVertical: isVerySmallScreen ? 10 : 12,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tipLabel,
                      {
                        fontSize: isVerySmallScreen ? 12 : 13,
                      },
                    ]}
                  >
                    Quick tip
                  </Text>

                  <Text
                    style={[
                      styles.tipText,
                      {
                        marginTop: 6,
                        fontSize: isVerySmallScreen ? 12 : 13,
                        lineHeight: isVerySmallScreen ? 18 : 19,
                      },
                    ]}
                  >
                    Try to remember both the emotion and the exact card position.
                  </Text>
                </View>

                {hasStats && (
                  <View
                    style={[
                      styles.bestRunCard,
                      {
                        marginTop: 10,
                        paddingHorizontal: isVerySmallScreen ? 12 : 14,
                        paddingVertical: isVerySmallScreen ? 10 : 12,
                      },
                    ]}
                  >
                    <Text style={styles.bestRunTitle}>Best run</Text>

                    <View style={styles.bestRunRow}>
                      <View style={styles.bestRunPill}>
                        <Text style={styles.bestRunPillLabel}>Moves</Text>
                        <Text style={styles.bestRunPillValue}>{bestScore ?? '--'}</Text>
                      </View>

                      <View style={styles.bestRunPill}>
                        <Text style={styles.bestRunPillLabel}>Time</Text>
                        <Text style={styles.bestRunPillValue}>{formatSeconds(bestTime)}</Text>
                      </View>
                    </View>
                  </View>
                )}
              </Animated.View>

              <View
                style={[
                  styles.buttonRow,
                  {
                    marginTop: isVerySmallScreen ? 18 : 24,
                  },
                ]}
              >
                <Pressable
                  style={[
                    styles.secondaryButton,
                    {
                      width: secondaryButtonWidth,
                      height: isVerySmallScreen ? 42 : 46,
                    },
                  ]}
                  onPress={handleOpenRules}
                >
                  <Text
                    style={[
                      styles.secondaryButtonText,
                      {
                        fontSize: isVerySmallScreen ? 14 : 15,
                      },
                    ]}
                  >
                    Rules
                  </Text>
                </Pressable>

                <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                  <Pressable
                    style={[
                      styles.startButton,
                      {
                        width: buttonWidth,
                        height: isVerySmallScreen ? 42 : 46,
                        opacity: isStarting ? 0.7 : 1,
                      },
                    ]}
                    onPress={handleStart}
                    onPressIn={pressMainButtonIn}
                    onPressOut={pressMainButtonOut}
                    disabled={isStarting}
                  >
                    <Text
                      style={[
                        styles.startButtonText,
                        {
                          fontSize: isVerySmallScreen ? 15 : 16,
                        },
                      ]}
                    >
                      Start Round
                    </Text>
                  </Pressable>
                </Animated.View>
              </View>

              <Pressable
                style={[
                  styles.quickStartButton,
                  {
                    width: introCardWidth,
                    marginTop: 12,
                    minHeight: isVerySmallScreen ? 40 : 42,
                  },
                ]}
                onPress={handleQuickStart}
                disabled={isStarting}
              >
                <Text style={styles.quickStartButtonText}>
                  {hasStats ? 'Beat your best result' : 'Quick start'}
                </Text>
              </Pressable>
            </Animated.View>
          </Animated.View>
        </ScrollView>

        <Modal visible={rulesVisible} transparent animationType="none" onRequestClose={handleCloseRules}>
          <View style={styles.modalOverlay}>
            <Animated.View
              style={[
                styles.modalCard,
                {
                  opacity: rulesOpacity,
                  transform: [{ scale: rulesScale }],
                  width: width < 340 ? width * 0.9 : width < 390 ? width * 0.86 : 328,
                  maxHeight: height * 0.78,
                },
              ]}
            >
              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScrollContent}
              >
                <Text style={styles.modalTitle}>How to Play</Text>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Goal</Text>
                  <Text style={styles.modalText}>
                    Open cards in pairs and find two identical emotions.
                  </Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Rules</Text>
                  <Text style={styles.modalText}>
                    Open two cards at a time. Matching cards stay open, mismatched cards close again.
                  </Text>
                  <Text style={styles.modalText}>
                    Keep going until all pairs are found and the board is fully cleared.
                  </Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Hints</Text>
                  <Text style={styles.modalText}>
                    Try to remember positions in small groups instead of the whole board at once.
                  </Text>
                  <Text style={styles.modalText}>
                    Focus on the cards you just revealed and use them to predict the next move.
                  </Text>
                </View>

                <Pressable style={styles.closeButton} onPress={handleCloseRules}>
                  <Text style={styles.closeButtonText}>Close</Text>
                </Pressable>
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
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
  },
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  topChip: {
    minWidth: 62,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  topChipText: {
    color: '#FFF7F8',
    fontSize: 12,
    fontWeight: '800',
  },
  topStatsChip: {
    minWidth: 118,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(158, 219, 44, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(231, 246, 169, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  topStatsChipText: {
    color: '#F4FFE0',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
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
  contentWrap: {
    width: '100%',
    alignItems: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  badge: {
    minWidth: 70,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(125, 78, 172, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#F8F1FF',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  introCard: {
    borderRadius: 18,
    backgroundColor: 'rgba(101, 55, 148, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  introTitle: {
    color: '#FFF7F8',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#3E1365',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  introText: {
    color: '#F6F0FF',
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: '#4A2A72',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  tipsPanel: {
    alignItems: 'center',
  },
  tipCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  tipLabel: {
    color: '#FFFBEA',
    fontWeight: '900',
    textAlign: 'center',
  },
  tipText: {
    color: '#FFF9E9',
    fontWeight: '700',
    textAlign: 'center',
  },
  bestRunCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(158, 219, 44, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(231, 246, 169, 0.34)',
  },
  bestRunTitle: {
    color: '#F4FFE0',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
  bestRunRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  bestRunPill: {
    minWidth: 92,
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  bestRunPillLabel: {
    color: '#E7F6A9',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  bestRunPillValue: {
    color: '#FFFCEB',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
  secondaryButton: {
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.34)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: '#FFF7F8',
    fontWeight: '900',
    textAlign: 'center',
  },
  startButton: {
    borderRadius: 10,
    backgroundColor: '#9EDB2C',
    borderWidth: 2,
    borderColor: '#E7F6A9',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  startButtonText: {
    color: '#FFFCEB',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#6D8B1E',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  quickStartButton: {
    borderRadius: 12,
    backgroundColor: '#F49A16',
    borderWidth: 1.5,
    borderColor: '#FFE4AE',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  quickStartButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(19, 7, 34, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  modalCard: {
    borderRadius: 22,
    backgroundColor: '#5E3790',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  modalScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
  },
  modalTitle: {
    color: '#FFF7F8',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 12,
  },
  modalSection: {
    marginTop: 8,
  },
  modalSectionTitle: {
    color: '#E7F6A9',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  modalText: {
    color: '#F6F0FF',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  closeButton: {
    marginTop: 18,
    alignSelf: 'center',
    minWidth: 112,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#9EDB2C',
    borderWidth: 2,
    borderColor: '#E7F6A9',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  closeButtonText: {
    color: '#FFFCEB',
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
});