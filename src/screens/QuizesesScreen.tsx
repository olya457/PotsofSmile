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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { quizLevels } from '../data/quizData';

type ScreenStep = 'intro' | 'question' | 'result';
type AnswerState = 'idle' | 'correct' | 'wrong';

type BestScoresMap = Record<number, number>;

const QUIZ_BG_UNIQUE_V1 = require('../assets/random_bg_unique_v1.png');
const QUIZ_TITLE_FRAME_UNIQUE_V1 = require('../assets/random_title_frame_unique_v1.png');
const QUIZ_INTRO_IMAGE_UNIQUE_V1 = require('../assets/quiz_intro_image_unique_v1.png');
const QUIZ_RESULT_WIN_IMAGE_UNIQUE_V1 = require('../assets/random_result_leprechaun_unique_v1.png');
const QUIZ_RESULT_LOSE_IMAGE_UNIQUE_V1 = require('../assets/quiz_result_lose_leprechaun_unique_v1.png');

const QUIZ_BEST_SCORES_KEY = 'quiz_best_scores_v4';
const QUIZ_TOTAL_WINS_KEY = 'quiz_total_wins_v2';
const QUIZ_TOTAL_PLAYS_KEY = 'quiz_total_plays_v2';
const QUIZ_UNLOCKED_LEVEL_KEY = 'quiz_unlocked_level_v1';
const QUIZ_LAST_LEVEL_KEY = 'quiz_last_level_v1';
const QUIZ_PERFECT_CLEARS_KEY = 'quiz_perfect_clears_v1';

export default function QuizScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallScreen = height < 760 || width < 360;
  const isVerySmallScreen = height < 700 || width < 340;

  const [screenStep, setScreenStep] = useState<ScreenStep>('intro');
  const [levelIndex, setLevelIndex] = useState(0);
  const [selectedIntroLevel, setSelectedIntroLevel] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [levelCompleted, setLevelCompleted] = useState(false);
  const [bestScores, setBestScores] = useState<BestScoresMap>({});
  const [totalWins, setTotalWins] = useState(0);
  const [totalPlays, setTotalPlays] = useState(0);
  const [unlockedLevel, setUnlockedLevel] = useState(1);
  const [lastLevel, setLastLevel] = useState(1);
  const [perfectClears, setPerfectClears] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(22)).current;
  const answerLockRef = useRef(false);
  const answerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentLevel = quizLevels[levelIndex];
  const currentQuestion = currentLevel.questions[questionIndex];
  const totalQuestions = currentLevel.questions.length;
  const answeredQuestions = correctCount + wrongCount;
  const remainingQuestions = totalQuestions - answeredQuestions;
  const passedLevel = correctCount >= 5;
  const impossibleToPass = correctCount + remainingQuestions < 5;
  const isLastLevel = currentLevel.level === quizLevels.length;
  const progressPercent = totalQuestions > 0 ? (questionIndex + 1) / totalQuestions : 0;
  const currentBestScore = bestScores[currentLevel.level] ?? 0;
  const accuracy = answeredQuestions > 0 ? Math.round((correctCount / answeredQuestions) * 100) : 0;
  const remainingToPass = Math.max(0, 5 - correctCount);
  const selectedLevelNumber = selectedIntroLevel + 1;
  const isSelectedLevelLocked = selectedLevelNumber > unlockedLevel;
  const introBestForSelected = bestScores[selectedLevelNumber] ?? 0;
  const finishedLevelsCount = Object.values(bestScores).filter(score => score >= 5).length;

  const titleFrameWidth = useMemo(() => {
    if (width < 340) return 230;
    if (width < 390) return 250;
    return 278;
  }, [width]);

  const titleFrameHeight = useMemo(() => {
    if (width < 340) return 70;
    if (width < 390) return 76;
    return 82;
  }, [width]);

  const introImageWidth = useMemo(() => {
    if (width < 340) return 210;
    if (width < 390) return 238;
    return 280;
  }, [width]);

  const resultImageSize = useMemo(() => {
    if (width < 340) return 118;
    if (width < 390) return 142;
    return 176;
  }, [width]);

  const questionCardWidth = useMemo(() => {
    if (width < 340) return width * 0.88;
    if (width < 390) return width * 0.84;
    return width * 0.78;
  }, [width]);

  const answerButtonWidth = useMemo(() => {
    if (width < 340) return width * 0.8;
    if (width < 390) return width * 0.76;
    return width * 0.7;
  }, [width]);

  const resultCardWidth = useMemo(() => {
    if (width < 340) return width * 0.88;
    if (width < 390) return width * 0.84;
    return width * 0.78;
  }, [width]);

  const mainButtonWidth = useMemo(() => {
    if (width < 340) return 152;
    if (width < 390) return 170;
    return 186;
  }, [width]);

  const smallButtonWidth = useMemo(() => {
    if (width < 340) return 104;
    if (width < 390) return 112;
    return 122;
  }, [width]);

  const topButtonWidth = useMemo(() => {
    if (width < 340) return 78;
    if (width < 390) return 84;
    return 90;
  }, [width]);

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

  const clearAnswerTimer = useCallback(() => {
    if (answerTimerRef.current) {
      clearTimeout(answerTimerRef.current);
      answerTimerRef.current = null;
    }
  }, []);

  const persistUnlockedLevel = useCallback(async (value: number) => {
    try {
      await AsyncStorage.setItem(QUIZ_UNLOCKED_LEVEL_KEY, String(value));
    } catch {}
  }, []);

  const persistLastLevel = useCallback(async (value: number) => {
    try {
      await AsyncStorage.setItem(QUIZ_LAST_LEVEL_KEY, String(value));
    } catch {}
  }, []);

  const persistPerfectClears = useCallback(async (value: number) => {
    try {
      await AsyncStorage.setItem(QUIZ_PERFECT_CLEARS_KEY, String(value));
    } catch {}
  }, []);

  const loadStoredStats = useCallback(async () => {
    try {
      const [bestRaw, winsRaw, playsRaw, unlockedRaw, lastRaw, perfectRaw] = await Promise.all([
        AsyncStorage.getItem(QUIZ_BEST_SCORES_KEY),
        AsyncStorage.getItem(QUIZ_TOTAL_WINS_KEY),
        AsyncStorage.getItem(QUIZ_TOTAL_PLAYS_KEY),
        AsyncStorage.getItem(QUIZ_UNLOCKED_LEVEL_KEY),
        AsyncStorage.getItem(QUIZ_LAST_LEVEL_KEY),
        AsyncStorage.getItem(QUIZ_PERFECT_CLEARS_KEY),
      ]);

      const parsedBest = bestRaw ? JSON.parse(bestRaw) : {};
      const safeUnlocked = Math.min(quizLevels.length, Math.max(1, Number(unlockedRaw) || 1));
      const safeLast = Math.min(quizLevels.length, Math.max(1, Number(lastRaw) || 1));

      setBestScores(parsedBest && typeof parsedBest === 'object' ? parsedBest : {});
      setTotalWins(winsRaw ? Number(winsRaw) || 0 : 0);
      setTotalPlays(playsRaw ? Number(playsRaw) || 0 : 0);
      setUnlockedLevel(safeUnlocked);
      setLastLevel(safeLast);
      setSelectedIntroLevel(safeLast - 1);
      setPerfectClears(perfectRaw ? Number(perfectRaw) || 0 : 0);
    } catch {
      setBestScores({});
      setTotalWins(0);
      setTotalPlays(0);
      setUnlockedLevel(1);
      setLastLevel(1);
      setSelectedIntroLevel(0);
      setPerfectClears(0);
    }
  }, []);

  const resetLevelState = useCallback(() => {
    clearAnswerTimer();
    answerLockRef.current = false;
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswerState('idle');
    setCorrectCount(0);
    setWrongCount(0);
    setCurrentStreak(0);
    setBestStreak(0);
    setLevelCompleted(false);
    setIsPaused(false);
  }, [clearAnswerTimer]);

  const resetQuiz = useCallback(() => {
    clearAnswerTimer();
    answerLockRef.current = false;
    setScreenStep('intro');
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswerState('idle');
    setCorrectCount(0);
    setWrongCount(0);
    setCurrentStreak(0);
    setBestStreak(0);
    setLevelCompleted(false);
    setIsPaused(false);
  }, [clearAnswerTimer]);

  const saveBestScoreForLevel = useCallback(
    async (level: number, score: number) => {
      const previousBest = bestScores[level] ?? 0;
      if (score <= previousBest) return score;

      const updated = { ...bestScores, [level]: score };
      setBestScores(updated);

      try {
        await AsyncStorage.setItem(QUIZ_BEST_SCORES_KEY, JSON.stringify(updated));
      } catch {}

      return score;
    },
    [bestScores],
  );

  const incrementStoredPlays = useCallback(async () => {
    const next = totalPlays + 1;
    setTotalPlays(next);
    try {
      await AsyncStorage.setItem(QUIZ_TOTAL_PLAYS_KEY, String(next));
    } catch {}
  }, [totalPlays]);

  const incrementStoredWins = useCallback(async () => {
    const next = totalWins + 1;
    setTotalWins(next);
    try {
      await AsyncStorage.setItem(QUIZ_TOTAL_WINS_KEY, String(next));
    } catch {}
  }, [totalWins]);

  useFocusEffect(
    useCallback(() => {
      loadStoredStats();
      resetQuiz();

      return () => {
        clearAnswerTimer();
        answerLockRef.current = false;
      };
    }, [clearAnswerTimer, loadStoredStats, resetQuiz]),
  );

  useEffect(() => {
    runScreenAnimation();
  }, [screenStep, questionIndex, levelIndex, correctCount, wrongCount, isPaused, runScreenAnimation]);

  const startLevel = useCallback(
    async (index: number) => {
      const safeIndex = Math.min(index, unlockedLevel - 1);
      resetLevelState();
      setLevelIndex(safeIndex);
      setScreenStep('question');
      await persistLastLevel(safeIndex + 1);
      setLastLevel(safeIndex + 1);
      await incrementStoredPlays();
    },
    [incrementStoredPlays, persistLastLevel, resetLevelState, unlockedLevel],
  );

  const handleStart = useCallback(async () => {
    if (isSelectedLevelLocked) return;
    await startLevel(selectedIntroLevel);
  }, [isSelectedLevelLocked, selectedIntroLevel, startLevel]);

  const handleContinueLast = useCallback(async () => {
    await startLevel(lastLevel - 1);
  }, [lastLevel, startLevel]);

  const handleExit = useCallback(() => {
    resetQuiz();
  }, [resetQuiz]);

  const finishLevel = useCallback(
    async (finalCorrect: number, finalWrong: number, finalBestStreak: number) => {
      clearAnswerTimer();
      answerLockRef.current = false;
      setCorrectCount(finalCorrect);
      setWrongCount(finalWrong);
      setBestStreak(finalBestStreak);
      setLevelCompleted(true);
      setScreenStep('result');
      setIsPaused(false);

      if (finalCorrect >= 5) {
        await incrementStoredWins();
        await saveBestScoreForLevel(currentLevel.level, finalCorrect);

        if (finalWrong === 0) {
          const nextPerfect = perfectClears + 1;
          setPerfectClears(nextPerfect);
          await persistPerfectClears(nextPerfect);
        }

        const nextUnlocked = Math.min(quizLevels.length, Math.max(unlockedLevel, currentLevel.level + 1));
        if (nextUnlocked !== unlockedLevel) {
          setUnlockedLevel(nextUnlocked);
          await persistUnlockedLevel(nextUnlocked);
        }
      }
    },
    [
      clearAnswerTimer,
      currentLevel.level,
      incrementStoredWins,
      perfectClears,
      persistPerfectClears,
      persistUnlockedLevel,
      saveBestScoreForLevel,
      unlockedLevel,
    ],
  );

  const goToNextQuestionOrResult = useCallback(
    (nextCorrectCount: number, nextWrongCount: number, nextStreak: number, nextBestStreak: number) => {
      const nextAnswered = nextCorrectCount + nextWrongCount;
      const nextRemaining = totalQuestions - nextAnswered;
      const nextPassed = nextCorrectCount >= 5;
      const nextImpossible = nextCorrectCount + nextRemaining < 5;
      const isLastQuestion = questionIndex === totalQuestions - 1;

      if (nextPassed || nextImpossible || isLastQuestion) {
        void finishLevel(nextCorrectCount, nextWrongCount, nextBestStreak);
        return;
      }

      answerTimerRef.current = setTimeout(() => {
        setCorrectCount(nextCorrectCount);
        setWrongCount(nextWrongCount);
        setCurrentStreak(nextStreak);
        setBestStreak(nextBestStreak);
        setQuestionIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setAnswerState('idle');
        answerLockRef.current = false;
      }, 650);
    },
    [finishLevel, questionIndex, totalQuestions],
  );

  const handleAnswer = useCallback(
    (optionIndex: number) => {
      if (answerState !== 'idle' || answerLockRef.current || isPaused) return;

      answerLockRef.current = true;

      const isCorrect = optionIndex === currentQuestion.correctIndex;
      const nextCorrectCount = isCorrect ? correctCount + 1 : correctCount;
      const nextWrongCount = isCorrect ? wrongCount : wrongCount + 1;
      const nextStreak = isCorrect ? currentStreak + 1 : 0;
      const nextBestStreak = Math.max(bestStreak, nextStreak);

      setSelectedAnswer(optionIndex);
      setAnswerState(isCorrect ? 'correct' : 'wrong');

      goToNextQuestionOrResult(
        nextCorrectCount,
        nextWrongCount,
        nextStreak,
        nextBestStreak,
      );
    },
    [
      answerState,
      bestStreak,
      correctCount,
      currentQuestion.correctIndex,
      currentStreak,
      goToNextQuestionOrResult,
      isPaused,
      wrongCount,
    ],
  );

  const handleNextLevel = useCallback(async () => {
    if (isLastLevel) {
      resetQuiz();
      return;
    }

    await startLevel(levelIndex + 1);
  }, [isLastLevel, levelIndex, resetQuiz, startLevel]);

  const handleTryAgain = useCallback(async () => {
    await startLevel(levelIndex);
  }, [levelIndex, startLevel]);

  const handleRestartFromIntro = useCallback(() => {
    resetQuiz();
  }, [resetQuiz]);

  const handleShare = useCallback(async () => {
    const message = passedLevel
      ? `Quiz\n\nLevel ${currentLevel.level} completed.\nScore: ${correctCount}/${totalQuestions}\nAccuracy: ${accuracy}%\nBest streak: ${bestStreak}`
      : `Quiz\n\nLevel ${currentLevel.level} finished.\nScore: ${correctCount}/${totalQuestions}\nAccuracy: ${accuracy}%\nBest streak: ${bestStreak}`;

    try {
      await Share.share({ message });
    } catch {}
  }, [accuracy, bestStreak, correctCount, currentLevel.level, passedLevel, totalQuestions]);

  const getAnswerStyle = useCallback(
    (index: number) => {
      if (answerState === 'idle') return styles.answerButtonDefault;
      if (index === currentQuestion.correctIndex) return styles.answerButtonCorrect;
      if (selectedAnswer === index && index !== currentQuestion.correctIndex) {
        return styles.answerButtonWrong;
      }
      return styles.answerButtonDefault;
    },
    [answerState, currentQuestion.correctIndex, selectedAnswer],
  );

  const getAnswerTextStyle = useCallback(
    (index: number) => {
      if (answerState === 'idle') return styles.answerButtonText;
      if (index === currentQuestion.correctIndex) return styles.answerButtonTextDark;
      if (selectedAnswer === index && index !== currentQuestion.correctIndex) {
        return styles.answerButtonTextLight;
      }
      return styles.answerButtonText;
    },
    [answerState, currentQuestion.correctIndex, selectedAnswer],
  );

  const questionDots = useMemo(
    () =>
      currentLevel.questions.map((_, index) => {
        const isActive = index === questionIndex;
        const isPassed = index < questionIndex;
        return (
          <View
            key={`dot_${index}`}
            style={[
              styles.progressDot,
              isActive ? styles.progressDotActive : null,
              isPassed ? styles.progressDotPassed : null,
            ]}
          />
        );
      }),
    [currentLevel.questions, questionIndex],
  );

  const selectedLevelStatusText = useMemo(() => {
    if (selectedLevelNumber > unlockedLevel) return 'Locked';
    if ((bestScores[selectedLevelNumber] ?? 0) >= 5) return 'Completed';
    return 'Available';
  }, [bestScores, selectedLevelNumber, unlockedLevel]);

  const bottomPadding = Math.max(insets.bottom + 88, 100);

  return (
    <ImageBackground source={QUIZ_BG_UNIQUE_V1} style={styles.bg} resizeMode="cover">
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: isVerySmallScreen ? 6 : 10,
              paddingBottom: bottomPadding,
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
                source={QUIZ_TITLE_FRAME_UNIQUE_V1}
                resizeMode="contain"
                style={styles.titleFrame}
              />
              <Text
                style={[
                  styles.titleFrameText,
                  {
                    fontSize: isVerySmallScreen ? 18 : isSmallScreen ? 19 : 20,
                  },
                ]}
              >
                Quiz
              </Text>
            </View>

            <View
              style={[
                styles.exitTopWrap,
                { minHeight: isVerySmallScreen ? 34 : 38, marginTop: 6 },
              ]}
            >
              {screenStep !== 'intro' && (
                <View style={styles.topButtonsRow}>
                  <Pressable
                    style={[styles.exitTopButton, { width: topButtonWidth }]}
                    onPress={handleExit}
                  >
                    <Text style={styles.exitTopButtonText}>Exit</Text>
                  </Pressable>

                  <View style={styles.topLevelBadge}>
                    <Text style={styles.topLevelBadgeText}>Level {currentLevel.level}</Text>
                  </View>

                  <Pressable
                    style={[styles.exitTopButton, { width: topButtonWidth }]}
                    onPress={() => setIsPaused(prev => !prev)}
                  >
                    <Text style={styles.exitTopButtonText}>{isPaused ? 'Resume' : 'Pause'}</Text>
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
              {screenStep === 'intro' && (
                <>
                  <Image
                    source={QUIZ_INTRO_IMAGE_UNIQUE_V1}
                    resizeMode="contain"
                    style={{
                      width: introImageWidth,
                      height: introImageWidth * 0.72,
                      marginTop: isVerySmallScreen ? 6 : 12,
                    }}
                  />

                  <View
                    style={[
                      styles.introStatsCard,
                      {
                        width: questionCardWidth,
                        marginTop: isVerySmallScreen ? 14 : 18,
                        paddingHorizontal: isVerySmallScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 12 : 14,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.introText,
                        {
                          fontSize: isVerySmallScreen ? 14 : 16,
                          lineHeight: isVerySmallScreen ? 22 : 25,
                        },
                      ]}
                    >
                      Choose a level and test how many answers you can uncover.
                    </Text>

                    <View style={styles.introInfoRow}>
                      <View style={styles.introInfoPill}>
                        <Text style={styles.introInfoLabel}>Unlocked</Text>
                        <Text style={styles.introInfoValue}>{unlockedLevel}</Text>
                      </View>

                      <View style={styles.introInfoPill}>
                        <Text style={styles.introInfoLabel}>Wins</Text>
                        <Text style={styles.introInfoValue}>{totalWins}</Text>
                      </View>

                      <View style={styles.introInfoPill}>
                        <Text style={styles.introInfoLabel}>Perfect</Text>
                        <Text style={styles.introInfoValue}>{perfectClears}</Text>
                      </View>
                    </View>

                    <View style={styles.introInfoRowBottom}>
                      <View style={styles.introInfoPillWide}>
                        <Text style={styles.introInfoLabel}>Finished Levels</Text>
                        <Text style={styles.introInfoValue}>{finishedLevelsCount}</Text>
                      </View>

                      <View style={styles.introInfoPillWide}>
                        <Text style={styles.introInfoLabel}>Plays</Text>
                        <Text style={styles.introInfoValue}>{totalPlays}</Text>
                      </View>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.levelSelectCard,
                      {
                        width: questionCardWidth,
                        marginTop: 14,
                        paddingHorizontal: isVerySmallScreen ? 12 : 16,
                        paddingVertical: isVerySmallScreen ? 12 : 14,
                      },
                    ]}
                  >
                    <Text style={styles.levelSelectTitle}>Selected Level</Text>

                    <View style={styles.levelPickerRow}>
                      <Pressable
                        style={[
                          styles.levelArrowButton,
                          { opacity: selectedIntroLevel > 0 ? 1 : 0.45 },
                        ]}
                        disabled={selectedIntroLevel <= 0}
                        onPress={() => setSelectedIntroLevel(prev => Math.max(0, prev - 1))}
                      >
                        <Text style={styles.levelArrowText}>‹</Text>
                      </Pressable>

                      <View style={styles.levelCenterCard}>
                        <Text style={styles.levelCenterNumber}>Level {selectedLevelNumber}</Text>
                        <Text style={styles.levelCenterMeta}>{selectedLevelStatusText}</Text>
                        <Text style={styles.levelCenterMeta}>Best Score {introBestForSelected}</Text>
                      </View>

                      <Pressable
                        style={[
                          styles.levelArrowButton,
                          { opacity: selectedIntroLevel < quizLevels.length - 1 ? 1 : 0.45 },
                        ]}
                        disabled={selectedIntroLevel >= quizLevels.length - 1}
                        onPress={() =>
                          setSelectedIntroLevel(prev => Math.min(quizLevels.length - 1, prev + 1))
                        }
                      >
                        <Text style={styles.levelArrowText}>›</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.introActionsColumn}>
                    <Pressable
                      style={[
                        styles.startButton,
                        styles.primaryIntroButton,
                        {
                          width: isVerySmallScreen ? 220 : 250,
                          height: isVerySmallScreen ? 52 : 58,
                          marginTop: isVerySmallScreen ? 20 : 24,
                          opacity: isSelectedLevelLocked ? 0.5 : 1,
                        },
                      ]}
                      onPress={handleStart}
                      disabled={isSelectedLevelLocked}
                    >
                      <Text
                        style={[
                          styles.startButtonText,
                          { fontSize: isVerySmallScreen ? 17 : 19 },
                        ]}
                      >
                        {isSelectedLevelLocked ? 'Level Locked' : 'Start Level'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.secondaryIntroButton,
                        {
                          width: isVerySmallScreen ? 220 : 250,
                          height: isVerySmallScreen ? 44 : 48,
                          marginTop: 10,
                        },
                      ]}
                      onPress={handleContinueLast}
                    >
                      <Text
                        style={[
                          styles.secondaryIntroButtonText,
                          { fontSize: isVerySmallScreen ? 15 : 16 },
                        ]}
                      >
                        Continue Level {lastLevel}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}

              {screenStep === 'question' && (
                <>
                  <View
                    style={[
                      styles.statusPanel,
                      {
                        width: questionCardWidth,
                        marginTop: isVerySmallScreen ? 6 : 10,
                        paddingHorizontal: isVerySmallScreen ? 10 : 12,
                        paddingVertical: isVerySmallScreen ? 10 : 12,
                      },
                    ]}
                  >
                    <View style={styles.statusTopRow}>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusLabel}>Question</Text>
                        <Text style={styles.statusValue}>
                          {questionIndex + 1}/{totalQuestions}
                        </Text>
                      </View>

                      <View style={styles.statusPill}>
                        <Text style={styles.statusLabel}>Correct</Text>
                        <Text style={styles.statusValue}>{correctCount}</Text>
                      </View>

                      <View style={styles.statusPill}>
                        <Text style={styles.statusLabel}>Wrong</Text>
                        <Text style={styles.statusValue}>{wrongCount}</Text>
                      </View>
                    </View>

                    <View style={styles.progressBarTrack}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${Math.max(6, progressPercent * 100)}%` },
                        ]}
                      />
                    </View>

                    <View style={styles.progressDotsRow}>{questionDots}</View>

                    <View style={styles.bottomMetaRow}>
                      <Text style={styles.bottomMetaText}>Need {remainingToPass} more</Text>
                      <Text style={styles.bottomMetaText}>Streak {currentStreak}</Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.questionCard,
                      {
                        width: questionCardWidth,
                        minHeight: isVerySmallScreen ? 86 : 100,
                        paddingHorizontal: isVerySmallScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 14 : 18,
                        marginTop: isVerySmallScreen ? 12 : 16,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.questionText,
                        {
                          fontSize: isVerySmallScreen ? 14 : 16,
                          lineHeight: isVerySmallScreen ? 22 : 26,
                        },
                      ]}
                    >
                      {currentQuestion.question}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.helperStatusText,
                      {
                        marginTop: 12,
                        fontSize: isVerySmallScreen ? 12 : 13,
                      },
                    ]}
                  >
                    {passedLevel
                      ? 'Level complete.'
                      : impossibleToPass
                      ? 'This level can no longer be completed.'
                      : `${remainingQuestions} questions left.`}
                  </Text>

                  <View style={{ marginTop: isVerySmallScreen ? 18 : 24, gap: 12 }}>
                    {currentQuestion.options.map((option, index) => (
                      <Pressable
                        key={`${currentQuestion.question}-${option}`}
                        style={[
                          styles.answerButton,
                          getAnswerStyle(index),
                          {
                            width: answerButtonWidth,
                            height: isVerySmallScreen ? 42 : 46,
                            opacity:
                              isPaused
                                ? 0.5
                                : answerState !== 'idle' &&
                                  selectedAnswer !== index &&
                                  index !== currentQuestion.correctIndex
                                ? 0.86
                                : 1,
                          },
                        ]}
                        onPress={() => handleAnswer(index)}
                        disabled={answerState !== 'idle' || isPaused}
                      >
                        <Text
                          style={[
                            getAnswerTextStyle(index),
                            { fontSize: isVerySmallScreen ? 16 : 18 },
                          ]}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {isPaused && (
                    <View
                      style={[
                        styles.pauseOverlay,
                        {
                          width: answerButtonWidth,
                          marginTop: 18,
                          paddingVertical: isVerySmallScreen ? 12 : 14,
                        },
                      ]}
                    >
                      <Text style={styles.pauseOverlayTitle}>Paused</Text>
                      <Text style={styles.pauseOverlayText}>Tap Resume to continue the round.</Text>
                    </View>
                  )}
                </>
              )}

              {screenStep === 'result' && (
                <>
                  <View
                    style={[
                      styles.resultCard,
                      {
                        width: resultCardWidth,
                        marginTop: isVerySmallScreen ? 10 : 18,
                        paddingHorizontal: isVerySmallScreen ? 14 : 18,
                        paddingVertical: isVerySmallScreen ? 14 : 20,
                        borderRadius: isVerySmallScreen ? 18 : 20,
                      },
                    ]}
                  >
                    <Image
                      source={
                        passedLevel
                          ? QUIZ_RESULT_WIN_IMAGE_UNIQUE_V1
                          : QUIZ_RESULT_LOSE_IMAGE_UNIQUE_V1
                      }
                      resizeMode="contain"
                      style={{
                        width: resultImageSize,
                        height: resultImageSize,
                      }}
                    />

                    <Text
                      style={[
                        styles.resultTitle,
                        {
                          marginTop: 4,
                          fontSize: isVerySmallScreen ? 20 : 24,
                        },
                      ]}
                    >
                      {passedLevel ? 'Level Complete' : 'Not This Time'}
                    </Text>

                    <Text
                      style={[
                        styles.resultText,
                        {
                          marginTop: 8,
                          fontSize: isVerySmallScreen ? 12 : 14,
                          lineHeight: isVerySmallScreen ? 20 : 23,
                        },
                      ]}
                    >
                      {passedLevel
                        ? 'Great job. You reached the target score for this level.'
                        : 'This round is over. Try again and improve your result.'}
                    </Text>

                    <View style={styles.resultStatsGrid}>
                      <View style={styles.resultStatCard}>
                        <Text style={styles.resultStatLabel}>Score</Text>
                        <Text style={styles.resultStatValue}>
                          {correctCount}/{totalQuestions}
                        </Text>
                      </View>

                      <View style={styles.resultStatCard}>
                        <Text style={styles.resultStatLabel}>Accuracy</Text>
                        <Text style={styles.resultStatValue}>{accuracy}%</Text>
                      </View>

                      <View style={styles.resultStatCard}>
                        <Text style={styles.resultStatLabel}>Best Streak</Text>
                        <Text style={styles.resultStatValue}>{bestStreak}</Text>
                      </View>

                      <View style={styles.resultStatCard}>
                        <Text style={styles.resultStatLabel}>Best Score</Text>
                        <Text style={styles.resultStatValue}>
                          {passedLevel ? Math.max(currentBestScore, correctCount) : currentBestScore}
                        </Text>
                      </View>
                    </View>

                    {levelCompleted && passedLevel && (
                      <Text style={styles.resultHintText}>
                        {isLastLevel
                          ? 'You completed all available levels.'
                          : `Level ${Math.min(quizLevels.length, currentLevel.level + 1)} is now available.`}
                      </Text>
                    )}
                  </View>

                  <View
                    style={[
                      styles.resultButtonsRow,
                      {
                        marginTop: isVerySmallScreen ? 18 : 22,
                        gap: isVerySmallScreen ? 8 : 10,
                      },
                    ]}
                  >
                    <Pressable
                      style={[
                        styles.iconButton,
                        {
                          width: isVerySmallScreen ? 44 : 48,
                          height: isVerySmallScreen ? 42 : 46,
                        },
                      ]}
                      onPress={handleShare}
                    >
                      <Text style={styles.iconButtonText}>↗</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.centerActionButton,
                        {
                          width: mainButtonWidth,
                          height: isVerySmallScreen ? 42 : 46,
                        },
                      ]}
                      onPress={passedLevel ? handleNextLevel : handleTryAgain}
                    >
                      <Text
                        style={[
                          styles.centerActionButtonText,
                          {
                            fontSize: isVerySmallScreen ? 16 : 18,
                          },
                        ]}
                      >
                        {passedLevel ? (isLastLevel ? 'Finish' : 'Next Level') : 'Try Again'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.iconButton,
                        {
                          width: isVerySmallScreen ? 44 : 48,
                          height: isVerySmallScreen ? 42 : 46,
                        },
                      ]}
                      onPress={handleExit}
                    >
                      <Text style={styles.iconButtonText}>⌂</Text>
                    </Pressable>
                  </View>

                  <View
                    style={[
                      styles.bottomSecondaryButtonsRow,
                      {
                        marginTop: 10,
                        gap: 10,
                      },
                    ]}
                  >
                    <Pressable
                      style={[
                        styles.secondaryActionButton,
                        {
                          width: smallButtonWidth,
                          height: isVerySmallScreen ? 38 : 40,
                        },
                      ]}
                      onPress={handleTryAgain}
                    >
                      <Text style={styles.secondaryActionButtonText}>Restart</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.secondaryActionButton,
                        {
                          width: smallButtonWidth,
                          height: isVerySmallScreen ? 38 : 40,
                        },
                      ]}
                      onPress={handleRestartFromIntro}
                    >
                      <Text style={styles.secondaryActionButtonText}>Menu</Text>
                    </Pressable>
                  </View>
                </>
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
  exitTopWrap: {
    width: '100%',
    alignItems: 'center',
  },
  topButtonsRow: {
    width: '100%',
    maxWidth: 340,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exitTopButton: {
    height: 32,
    borderRadius: 8,
    backgroundColor: '#A33CFF',
    borderWidth: 1,
    borderColor: '#D5B3FF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  exitTopButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  topLevelBadge: {
    minWidth: 96,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFCF43',
    borderWidth: 1,
    borderColor: '#7D3C00',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  topLevelBadgeText: {
    color: '#572100',
    fontSize: 13,
    fontWeight: '900',
  },
  introStatsCard: {
    backgroundColor: 'rgba(113, 67, 196, 0.9)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#4F1D88',
    alignItems: 'center',
  },
  introText: {
    color: '#FFD338',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(88, 38, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 1.5,
  },
  introInfoRow: {
    marginTop: 14,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  introInfoRowBottom: {
    marginTop: 10,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  introInfoPill: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#F1E7A8',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  introInfoPillWide: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#FFF5D1',
    borderWidth: 1.5,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  introInfoLabel: {
    color: '#6A4720',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  introInfoValue: {
    color: '#1A120B',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  levelSelectCard: {
    backgroundColor: 'rgba(241, 231, 168, 0.96)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#6D240C',
  },
  levelSelectTitle: {
    color: '#6A4720',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  levelPickerRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  levelArrowButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#8B2CF5',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelArrowText: {
    color: '#FFF7F8',
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 24,
  },
  levelCenterCard: {
    flex: 1,
    minHeight: 78,
    borderRadius: 12,
    backgroundColor: '#FFF6D8',
    borderWidth: 1.5,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  levelCenterNumber: {
    color: '#1A120B',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  levelCenterMeta: {
    color: '#6A4720',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 3,
  },
  introActionsColumn: {
    alignItems: 'center',
  },
  primaryIntroButton: {
    borderRadius: 30,
  },
  startButton: {
    backgroundColor: '#8B2CF5',
    borderWidth: 3,
    borderColor: '#F0B642',
    justifyContent: 'center',
    alignItems: 'center',
  },
  startButtonText: {
    color: '#FFF2E9',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: '#5E1A8A',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  secondaryIntroButton: {
    borderRadius: 16,
    backgroundColor: '#FF9800',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryIntroButtonText: {
    color: '#FFF6E4',
    fontWeight: '900',
    textAlign: 'center',
  },
  statusPanel: {
    backgroundColor: 'rgba(241, 231, 168, 0.96)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#6D240C',
  },
  statusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPill: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: '#FFF5D1',
    borderWidth: 1,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  statusLabel: {
    color: '#7A5115',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
  },
  statusValue: {
    color: '#1A120B',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  progressBarTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: '#D4B89D',
    overflow: 'hidden',
    marginTop: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#8B2CF5',
  },
  progressDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D4B89D',
    borderWidth: 1,
    borderColor: '#8B5A23',
  },
  progressDotActive: {
    backgroundColor: '#8B2CF5',
    borderColor: '#4F1D88',
    transform: [{ scale: 1.15 }],
  },
  progressDotPassed: {
    backgroundColor: '#39EF45',
    borderColor: '#237B16',
  },
  bottomMetaRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bottomMetaText: {
    color: '#5D3B14',
    fontSize: 12,
    fontWeight: '800',
  },
  questionCard: {
    backgroundColor: 'rgba(113, 67, 196, 0.96)',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#4F1D88',
    justifyContent: 'center',
  },
  questionText: {
    color: '#F7F0FF',
    fontWeight: '700',
    textAlign: 'center',
  },
  helperStatusText: {
    color: '#FFF5D1',
    fontWeight: '800',
    textAlign: 'center',
  },
  answerButton: {
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  answerButtonDefault: {
    backgroundColor: '#FFA306',
    borderColor: '#6D240C',
  },
  answerButtonCorrect: {
    backgroundColor: '#39EF45',
    borderColor: '#237B16',
  },
  answerButtonWrong: {
    backgroundColor: '#DD2B18',
    borderColor: '#8A140C',
  },
  answerButtonText: {
    color: '#FFF5E5',
    fontWeight: '900',
    textAlign: 'center',
  },
  answerButtonTextDark: {
    color: '#0E2D09',
    fontWeight: '900',
    textAlign: 'center',
  },
  answerButtonTextLight: {
    color: '#FFF5E5',
    fontWeight: '900',
    textAlign: 'center',
  },
  pauseOverlay: {
    borderRadius: 14,
    backgroundColor: 'rgba(241, 231, 168, 0.96)',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  pauseOverlayTitle: {
    color: '#1A120B',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  pauseOverlayText: {
    color: '#6A4720',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  resultCard: {
    backgroundColor: '#F1E7A8',
    borderWidth: 2,
    borderColor: '#551C0F',
    alignItems: 'center',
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
  resultStatsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 16,
  },
  resultStatCard: {
    width: '47%',
    minHeight: 64,
    borderRadius: 12,
    backgroundColor: '#FFF6D8',
    borderWidth: 1.5,
    borderColor: '#8A5B16',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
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
    marginTop: 4,
  },
  resultHintText: {
    marginTop: 14,
    color: '#6B3E00',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  resultButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    borderRadius: 10,
    backgroundColor: '#FF9800',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconButtonText: {
    color: '#FFF6E4',
    fontSize: 22,
    fontWeight: '900',
  },
  centerActionButton: {
    borderRadius: 10,
    backgroundColor: '#FF9800',
    borderWidth: 1.5,
    borderColor: '#6D240C',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  centerActionButtonText: {
    color: '#FFF6E4',
    fontWeight: '900',
    textAlign: 'center',
  },
  bottomSecondaryButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryActionButton: {
    borderRadius: 10,
    backgroundColor: '#8B2CF5',
    borderWidth: 1.5,
    borderColor: '#D5B3FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  secondaryActionButtonText: {
    color: '#FFF7F8',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
});