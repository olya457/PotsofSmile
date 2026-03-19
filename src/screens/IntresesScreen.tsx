import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Intro'>;

type IntroItem = {
  id: string;
  image: any;
  title: string;
  description: string;
};

const BG_IMAGE_INTRO_UNIQUE_V2 = require('../assets/intro_bg_unique_v2.png');
const INTRO_CARD_IMAGE_WORLD_UNIQUE_V1 = require('../assets/intro_card_image_world_unique_v1.png');
const INTRO_CARD_IMAGE_SPARK_UNIQUE_V1 = require('../assets/intro_card_image_spark_unique_v1.png');
const INTRO_CARD_IMAGE_BOOK_UNIQUE_V1 = require('../assets/intro_card_image_book_unique_v1.png');
const INTRO_CARD_IMAGE_QUIZ_UNIQUE_V1 = require('../assets/intro_card_image_quiz_unique_v1.png');
const INTRO_CARD_IMAGE_MATCH_UNIQUE_V1 = require('../assets/intro_card_image_match_unique_v1.png');
const INTRO_CARD_IMAGE_GUIDE_UNIQUE_V1 = require('../assets/intro_card_image_guide_unique_v1.png');

const introData: IntroItem[] = [
  {
    id: 'intro-world-unique-v1',
    image: INTRO_CARD_IMAGE_WORLD_UNIQUE_V1,
    title: 'A Small World\nof Bright Moments',
    description: 'Every day holds a tiny spark of adventure.',
  },
  {
    id: 'intro-spark-unique-v1',
    image: INTRO_CARD_IMAGE_SPARK_UNIQUE_V1,
    title: 'Spin the Random Spark',
    description: 'Press the magic button and receive a small quest for today.',
  },
  {
    id: 'intro-book-unique-v1',
    image: INTRO_CARD_IMAGE_BOOK_UNIQUE_V1,
    title: 'Stories for Every Mood',
    description: 'Choose your mood and discover a short tale waiting just for you.',
  },
  {
    id: 'intro-quiz-unique-v1',
    image: INTRO_CARD_IMAGE_QUIZ_UNIQUE_V1,
    title: 'A Curious Quiz Awaits',
    description: 'Little questions, surprising answers, and fun discoveries.',
  },
  {
    id: 'intro-match-unique-v1',
    image: INTRO_CARD_IMAGE_MATCH_UNIQUE_V1,
    title: 'Find the Hidden Emotions',
    description: 'Flip the cards and match the smiling faces hidden beneath.',
  },
  {
    id: 'intro-guide-unique-v1',
    image: INTRO_CARD_IMAGE_GUIDE_UNIQUE_V1,
    title: 'Meet the Cheerful Guide',
    description: 'A cheerful helper is here to lead you through this little world of wonders.',
  },
];

const AUTO_PROGRESS_MS = 5200;

export default function IntroScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const animationLockedRef = useRef(false);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const imageOpacity = useRef(new Animated.Value(0)).current;
  const imageScale = useRef(new Animated.Value(0.82)).current;
  const imageRotate = useRef(new Animated.Value(-1)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(18)).current;

  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;

  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonTranslateY = useRef(new Animated.Value(16)).current;

  const dotsOpacity = useRef(new Animated.Value(0)).current;
  const dotsTranslateY = useRef(new Animated.Value(12)).current;

  const progressAnim = useRef(new Animated.Value(0)).current;
  const topBarAnim = useRef(new Animated.Value(0)).current;

  const isVerySmallScreen = height < 700 || width < 340;
  const isSmallScreen = height < 780 || width < 380;
  const isLast = currentIndex === introData.length - 1;
  const currentItem = introData[currentIndex];

  const heroImageSize = useMemo(() => {
    if (width < 340) return 156;
    if (width < 370) return 172;
    if (width < 400) return 188;
    return 216;
  }, [width]);

  const titleFontSize = useMemo(() => {
    if (width < 340) return 18;
    if (width < 380) return 20;
    return 24;
  }, [width]);

  const titleLineHeight = useMemo(() => {
    if (width < 340) return 22;
    if (width < 380) return 24;
    return 29;
  }, [width]);

  const descriptionFontSize = useMemo(() => {
    if (width < 340) return 13;
    if (width < 380) return 14;
    return 15;
  }, [width]);

  const descriptionLineHeight = useMemo(() => {
    if (width < 340) return 18;
    if (width < 380) return 19;
    return 20;
  }, [width]);

  const descriptionCardWidth = useMemo(() => {
    if (width < 340) return width * 0.86;
    if (width < 380) return width * 0.82;
    return Math.min(width * 0.76, 332);
  }, [width]);

  const progressWidth = useMemo(() => {
    if (width < 340) return 108;
    if (width < 380) return 124;
    return 146;
  }, [width]);

  const sideButtonWidth = useMemo(() => {
    if (width < 340) return 88;
    if (width < 380) return 96;
    return 104;
  }, [width]);

  const mainButtonWidth = useMemo(() => {
    if (width < 340) return 124;
    if (width < 380) return 136;
    return 148;
  }, [width]);

  const bottomSafePadding = useMemo(() => {
    return Math.max(insets.bottom + 42, 64);
  }, [insets.bottom]);

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const resetAnimationValues = useCallback(() => {
    imageOpacity.setValue(0);
    imageScale.setValue(0.82);
    imageRotate.setValue(-1);
    titleOpacity.setValue(0);
    titleTranslateY.setValue(18);
    cardOpacity.setValue(0);
    cardScale.setValue(0.92);
    buttonOpacity.setValue(0);
    buttonTranslateY.setValue(16);
    dotsOpacity.setValue(0);
    dotsTranslateY.setValue(12);
    progressAnim.setValue(0);
    topBarAnim.setValue(0);
  }, [
    imageOpacity,
    imageScale,
    imageRotate,
    titleOpacity,
    titleTranslateY,
    cardOpacity,
    cardScale,
    buttonOpacity,
    buttonTranslateY,
    dotsOpacity,
    dotsTranslateY,
    progressAnim,
    topBarAnim,
  ]);

  const handleComplete = useCallback(() => {
    if (animationLockedRef.current) return;
    clearAutoTimer();
    navigation.replace('MainTabs');
  }, [clearAutoTimer, navigation]);

  const goToIndex = useCallback((index: number) => {
    setCurrentIndex(Math.max(0, Math.min(index, introData.length - 1)));
  }, []);

  const handleNext = useCallback(() => {
    if (animationLockedRef.current) return;

    if (isLast) {
      handleComplete();
      return;
    }

    goToIndex(currentIndex + 1);
  }, [currentIndex, goToIndex, handleComplete, isLast]);

  const handlePrev = useCallback(() => {
    if (animationLockedRef.current) return;
    goToIndex(currentIndex - 1);
  }, [currentIndex, goToIndex]);

  const handleSkip = useCallback(() => {
    if (animationLockedRef.current) return;
    handleComplete();
  }, [handleComplete]);

  const handleDotPress = useCallback(
    (index: number) => {
      if (animationLockedRef.current || index === currentIndex) return;
      goToIndex(index);
    },
    [currentIndex, goToIndex],
  );

  const handleHeroPress = useCallback(() => {
    if (animationLockedRef.current) return;
    handleNext();
  }, [handleNext]);

  const runEntryAnimation = useCallback(() => {
    animationLockedRef.current = true;
    clearAutoTimer();
    resetAnimationValues();

    Animated.parallel([
      Animated.timing(imageOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(imageScale, {
        toValue: 1,
        speed: 11,
        bounciness: 7,
        useNativeDriver: true,
      }),
      Animated.timing(imageRotate, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(90),
        Animated.parallel([
          Animated.timing(titleOpacity, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(titleTranslateY, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(160),
        Animated.parallel([
          Animated.timing(cardOpacity, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(cardScale, {
            toValue: 1,
            speed: 12,
            bounciness: 5,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(210),
        Animated.parallel([
          Animated.timing(dotsOpacity, {
            toValue: 1,
            duration: 220,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(dotsTranslateY, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(250),
        Animated.parallel([
          Animated.timing(buttonOpacity, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(buttonTranslateY, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(() => {
      animationLockedRef.current = false;
    });

    if (autoPlay && !isLast) {
      Animated.timing(topBarAnim, {
        toValue: 1,
        duration: AUTO_PROGRESS_MS,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();

      autoTimerRef.current = setTimeout(() => {
        if (!animationLockedRef.current) {
          goToIndex(currentIndex + 1);
        }
      }, AUTO_PROGRESS_MS);
    }
  }, [
    autoPlay,
    buttonOpacity,
    buttonTranslateY,
    cardOpacity,
    cardScale,
    clearAutoTimer,
    currentIndex,
    dotsOpacity,
    dotsTranslateY,
    goToIndex,
    imageOpacity,
    imageRotate,
    imageScale,
    isLast,
    progressAnim,
    resetAnimationValues,
    titleOpacity,
    titleTranslateY,
    topBarAnim,
  ]);

  useEffect(() => {
    runEntryAnimation();
    return () => {
      clearAutoTimer();
    };
  }, [currentIndex, runEntryAnimation, clearAutoTimer]);

  const progressFillWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ((currentIndex + 1) / introData.length) * progressWidth],
  });

  const autoFillWidth = topBarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, progressWidth],
  });

  return (
    <ImageBackground source={BG_IMAGE_INTRO_UNIQUE_V2} style={styles.background} resizeMode="cover">
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View
          style={[
            styles.topArea,
            {
              paddingTop: Math.max(insets.top * 0.18, 4),
              paddingHorizontal: isSmallScreen ? 14 : 16,
            },
          ]}
        >
          <View style={styles.topRow}>
            <Pressable
              style={[styles.skipButton, isLast && styles.skipButtonHidden]}
              onPress={handleSkip}
              disabled={isLast}
            >
              <Text style={styles.skipButtonText}>Skip</Text>
            </Pressable>

            <Pressable
              style={[styles.autoButton, autoPlay && styles.autoButtonActive]}
              onPress={() => setAutoPlay(prev => !prev)}
            >
              <Text style={[styles.autoButtonText, autoPlay && styles.autoButtonTextActive]}>
                {autoPlay ? 'Auto' : 'Manual'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.progressWrap}>
            <Text style={styles.progressText}>
              {currentIndex + 1}/{introData.length}
            </Text>

            <View style={[styles.progressTrack, { width: progressWidth }]}>
              <Animated.View style={[styles.progressFill, { width: progressFillWidth }]} />
            </View>

            {!isLast && autoPlay && (
              <View style={[styles.autoTrack, { width: progressWidth }]}>
                <Animated.View style={[styles.autoFill, { width: autoFillWidth }]} />
              </View>
            )}
          </View>
        </View>

        <View style={styles.page}>
          <View
            style={[
              styles.contentWrap,
              {
                paddingHorizontal: isSmallScreen ? 18 : 24,
                paddingBottom: bottomSafePadding,
              },
            ]}
          >
            <Pressable onPress={handleHeroPress} style={styles.heroPressable}>
              <Animated.Image
                key={currentItem.id}
                source={currentItem.image}
                resizeMode="contain"
                style={[
                  styles.heroImage,
                  {
                    width: heroImageSize,
                    height: heroImageSize,
                    marginTop: isVerySmallScreen ? -10 : -4,
                    opacity: imageOpacity,
                    transform: [
                      { scale: imageScale },
                      {
                        rotate: imageRotate.interpolate({
                          inputRange: [-1, 0],
                          outputRange: ['-7deg', '0deg'],
                        }),
                      },
                    ],
                  },
                ]}
              />
            </Pressable>

            <Animated.Text
              style={[
                styles.title,
                {
                  fontSize: titleFontSize,
                  lineHeight: titleLineHeight,
                  marginTop: isVerySmallScreen ? 6 : isSmallScreen ? 10 : 14,
                  opacity: titleOpacity,
                  transform: [{ translateY: titleTranslateY }],
                },
              ]}
            >
              {currentItem.title}
            </Animated.Text>

            <Animated.View
              style={[
                styles.descriptionCard,
                {
                  width: descriptionCardWidth,
                  paddingHorizontal: isVerySmallScreen ? 14 : 16,
                  paddingVertical: isVerySmallScreen ? 11 : 13,
                  marginTop: isVerySmallScreen ? 10 : isSmallScreen ? 12 : 16,
                  borderRadius: isVerySmallScreen ? 16 : 18,
                  opacity: cardOpacity,
                  transform: [{ scale: cardScale }],
                },
              ]}
            >
              <Text
                style={[
                  styles.description,
                  {
                    fontSize: descriptionFontSize,
                    lineHeight: descriptionLineHeight,
                  },
                ]}
              >
                {currentItem.description}
              </Text>
            </Animated.View>

            <Animated.View
              style={[
                styles.dotsRow,
                {
                  marginTop: isVerySmallScreen ? 14 : 18,
                  opacity: dotsOpacity,
                  transform: [{ translateY: dotsTranslateY }],
                },
              ]}
            >
              {introData.map((item, index) => {
                const active = index === currentIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleDotPress(index)}
                    style={[styles.dot, active && styles.dotActive]}
                  />
                );
              })}
            </Animated.View>

            <Animated.View
              style={[
                styles.buttonRow,
                {
                  marginTop: isVerySmallScreen ? 16 : 20,
                  opacity: buttonOpacity,
                  transform: [{ translateY: buttonTranslateY }],
                },
              ]}
            >
              <Pressable
                style={[
                  styles.secondaryButton,
                  {
                    width: sideButtonWidth,
                  },
                  currentIndex === 0 && styles.secondaryButtonDisabled,
                ]}
                onPress={handlePrev}
                disabled={currentIndex === 0}
              >
                <Text
                  style={[
                    styles.secondaryButtonText,
                    currentIndex === 0 && styles.secondaryButtonTextDisabled,
                  ]}
                >
                  Back
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.nextButton,
                  {
                    width: mainButtonWidth,
                  },
                ]}
                onPress={handleNext}
              >
                <Text style={styles.nextButtonText}>
                  {isLast ? 'Start' : 'Next'}
                </Text>
              </Pressable>
            </Animated.View>

            {isLast && (
              <Pressable style={styles.startNowButton} onPress={handleComplete}>
                <Text style={styles.startNowButtonText}>Start now</Text>
              </Pressable>
            )}

            {!isLast && (
              <Text style={styles.hintText}>Tap the image or press Next</Text>
            )}
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  topArea: {
    zIndex: 5,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skipButton: {
    minWidth: 56,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F49A16',
    borderWidth: 1,
    borderColor: '#FFE4AE',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  skipButtonHidden: {
    opacity: 0,
  },
  skipButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  autoButton: {
    minWidth: 72,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  autoButtonActive: {
    backgroundColor: '#A8DB2C',
    borderColor: '#D9F485',
  },
  autoButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  autoButtonTextActive: {
    color: '#446300',
  },
  progressWrap: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  progressText: {
    color: '#F8F5E8',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
    textShadowColor: 'rgba(73, 52, 24, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1.2,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.26)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  autoTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginTop: 6,
  },
  autoFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#A8DB2C',
  },
  page: {
    flex: 1,
    alignItems: 'center',
  },
  contentWrap: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {},
  title: {
    color: '#F8F5E8',
    fontWeight: '800',
    textAlign: 'center',
    textShadowColor: 'rgba(73, 52, 24, 0.65)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1.5,
  },
  descriptionCard: {
    backgroundColor: '#A8DB2C',
    borderWidth: 1.5,
    borderColor: '#79AD1A',
    shadowColor: '#5E8D12',
    shadowOpacity: 0.25,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  description: {
    color: '#FFFDF2',
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(73, 52, 24, 0.38)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 18,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: {
    width: 22,
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  secondaryButton: {
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.36)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonDisabled: {
    opacity: 0.45,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButtonTextDisabled: {
    color: 'rgba(255,255,255,0.9)',
  },
  nextButton: {
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F49A16',
    borderWidth: 1,
    borderColor: '#FFE4AE',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  startNowButton: {
    marginTop: 12,
    minWidth: 144,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#A8DB2C',
    borderWidth: 1,
    borderColor: '#E7FFB1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startNowButtonText: {
    color: '#446300',
    fontSize: 13,
    fontWeight: '900',
  },
  hintText: {
    marginTop: 12,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});