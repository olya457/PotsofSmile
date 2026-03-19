import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ImageBackground,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
  Pressable,
  StatusBar,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;
type SplashPhase = 'web' | 'image';

const BG_IMAGE_UNIQUE_V1 = require('../assets/splash_bg_unique_v1.png');
const CENTER_IMAGE_UNIQUE_V1 = require('../assets/splash_center_anim_unique_v1.png');

const WEB_PHASE_DURATION = 2600;
const IMAGE_PHASE_DURATION = 2100;
const WEB_FADE_DURATION = 260;
const IMAGE_FADE_DURATION = 420;

export default function SplashScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();

  const isSmallScreen = height < 750 || width < 360;
  const isVerySmallScreen = height < 690 || width < 340;

  const [phase, setPhase] = useState<SplashPhase>('web');
  const [webReady, setWebReady] = useState(false);

  const hasNavigatedRef = useRef(false);
  const phaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const webOpacity = useRef(new Animated.Value(1)).current;
  const imageOpacity = useRef(new Animated.Value(0)).current;
  const imageScale = useRef(new Animated.Value(0.88)).current;
  const imageTranslateY = useRef(new Animated.Value(18)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.94)).current;
  const cardTranslateY = useRef(new Animated.Value(18)).current;

  const cardWidth = useMemo(() => {
    if (width < 340) return width * 0.82;
    if (width < 390) return width * 0.84;
    return width * 0.86;
  }, [width]);

  const cardHeight = useMemo(() => {
    if (height < 680) return 210;
    if (isSmallScreen) return 228;
    return 270;
  }, [height, isSmallScreen]);

  const imageSize = useMemo(() => {
    if (width < 340) return 134;
    if (width < 390) return 154;
    return 186;
  }, [width]);

  const loaderSize = useMemo(() => {
    if (width < 340) return 138;
    if (width < 390) return 154;
    return 182;
  }, [width]);

  const clearTimers = useCallback(() => {
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }

    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }, []);

  const goNext = useCallback(() => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    clearTimers();
    navigation.replace('Intro');
  }, [clearTimers, navigation]);

  const showImagePhase = useCallback(() => {
    if (phase === 'image') return;

    setPhase('image');

    Animated.parallel([
      Animated.timing(webOpacity, {
        toValue: 0,
        duration: WEB_FADE_DURATION,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(imageOpacity, {
        toValue: 1,
        duration: IMAGE_FADE_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(imageScale, {
        toValue: 1,
        duration: 820,
        easing: Easing.out(Easing.back(1.18)),
        useNativeDriver: true,
      }),
      Animated.timing(imageTranslateY, {
        toValue: 0,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [imageOpacity, imageScale, imageTranslateY, phase, webOpacity]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.back(1.08)),
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [cardOpacity, cardScale, cardTranslateY]);

  useEffect(() => {
    clearTimers();

    phaseTimerRef.current = setTimeout(() => {
      showImagePhase();
    }, WEB_PHASE_DURATION);

    navTimerRef.current = setTimeout(() => {
      goNext();
    }, WEB_PHASE_DURATION + IMAGE_PHASE_DURATION);

    return () => {
      clearTimers();
    };
  }, [clearTimers, goNext, showImagePhase]);

  const handleSkip = useCallback(() => {
    if (phase === 'web') {
      showImagePhase();
      clearTimers();

      navTimerRef.current = setTimeout(() => {
        goNext();
      }, 1200);

      return;
    }

    goNext();
  }, [clearTimers, goNext, phase, showImagePhase]);

  const handleWebLoaded = useCallback(() => {
    setWebReady(true);
  }, []);

  const loaderHtml = useMemo(() => {
    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
          />
          <style>
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
            }

            html, body {
              width: 100%;
              height: 100%;
              overflow: hidden;
              background: #d9d9d9;
            }

            body {
              display: flex;
              align-items: center;
              justify-content: center;
            }

            .wrap {
              width: 100%;
              height: 100%;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #d9d9d9;
            }

            .pencil {
              display: block;
              width: ${loaderSize}px;
              height: ${loaderSize}px;
            }

            .pencil__body1,
            .pencil__body2,
            .pencil__body3,
            .pencil__eraser,
            .pencil__eraser-skew,
            .pencil__point,
            .pencil__rotate,
            .pencil__stroke {
              animation-duration: 3s;
              animation-timing-function: linear;
              animation-iteration-count: infinite;
            }

            .pencil__body1,
            .pencil__body2,
            .pencil__body3 {
              transform: rotate(-90deg);
              transform-origin: 100px 100px;
            }

            .pencil__body1 {
              animation-name: pencilBody1;
            }

            .pencil__body2 {
              animation-name: pencilBody2;
            }

            .pencil__body3 {
              animation-name: pencilBody3;
            }

            .pencil__eraser {
              animation-name: pencilEraser;
              transform: rotate(-90deg) translate(49px, 0);
              transform-origin: 100px 100px;
            }

            .pencil__eraser-skew {
              animation-name: pencilEraserSkew;
              animation-timing-function: ease-in-out;
            }

            .pencil__point {
              animation-name: pencilPoint;
              transform: rotate(-90deg) translate(49px, -30px);
              transform-origin: 100px 100px;
            }

            .pencil__rotate {
              animation-name: pencilRotate;
              transform-origin: 100px 100px;
            }

            .pencil__stroke {
              animation-name: pencilStroke;
              transform: translate(100px, 100px) rotate(-113deg);
              transform-origin: 0 0;
            }

            @keyframes pencilBody1 {
              from, to {
                stroke-dashoffset: 351.86;
                transform: rotate(-90deg);
              }
              50% {
                stroke-dashoffset: 150.8;
                transform: rotate(-225deg);
              }
            }

            @keyframes pencilBody2 {
              from, to {
                stroke-dashoffset: 406.84;
                transform: rotate(-90deg);
              }
              50% {
                stroke-dashoffset: 174.36;
                transform: rotate(-225deg);
              }
            }

            @keyframes pencilBody3 {
              from, to {
                stroke-dashoffset: 296.88;
                transform: rotate(-90deg);
              }
              50% {
                stroke-dashoffset: 127.23;
                transform: rotate(-225deg);
              }
            }

            @keyframes pencilEraser {
              from, to {
                transform: rotate(-45deg) translate(49px, 0);
              }
              50% {
                transform: rotate(0deg) translate(49px, 0);
              }
            }

            @keyframes pencilEraserSkew {
              from, 32.5%, 67.5%, to {
                transform: skewX(0);
              }
              35%, 65% {
                transform: skewX(-4deg);
              }
              37.5%, 62.5% {
                transform: skewX(8deg);
              }
              40%, 45%, 50%, 55%, 60% {
                transform: skewX(-15deg);
              }
              42.5%, 47.5%, 52.5%, 57.5% {
                transform: skewX(15deg);
              }
            }

            @keyframes pencilPoint {
              from, to {
                transform: rotate(-90deg) translate(49px, -30px);
              }
              50% {
                transform: rotate(-225deg) translate(49px, -30px);
              }
            }

            @keyframes pencilRotate {
              from {
                transform: translate(100px, 100px) rotate(0);
              }
              to {
                transform: translate(100px, 100px) rotate(720deg);
              }
            }

            @keyframes pencilStroke {
              from {
                stroke-dashoffset: 439.82;
                transform: translate(100px, 100px) rotate(-113deg);
              }
              50% {
                stroke-dashoffset: 164.93;
                transform: translate(100px, 100px) rotate(-113deg);
              }
              75%, to {
                stroke-dashoffset: 439.82;
                transform: translate(100px, 100px) rotate(112deg);
              }
            }
          </style>
        </head>
        <body>
          <div class="wrap">
            <svg class="pencil" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-label="Loading">
              <circle
                class="pencil__stroke"
                cx="0"
                cy="0"
                r="70"
                fill="none"
                stroke="#111111"
                stroke-width="4"
                stroke-dasharray="439.82 439.82"
                stroke-linecap="round"
              ></circle>

              <g class="pencil__rotate">
                <g fill="none">
                  <circle
                    class="pencil__body1"
                    cx="100"
                    cy="100"
                    r="64"
                    stroke="#BA946C"
                    stroke-width="30"
                    stroke-dasharray="402.12 402.12"
                    stroke-dashoffset="351.86"
                    stroke-linecap="butt"
                  ></circle>
                  <circle
                    class="pencil__body2"
                    cx="100"
                    cy="100"
                    r="64"
                    stroke="#9B734A"
                    stroke-width="18"
                    stroke-dasharray="402.12 402.12"
                    stroke-dashoffset="351.86"
                    stroke-linecap="butt"
                  ></circle>
                  <circle
                    class="pencil__body3"
                    cx="100"
                    cy="100"
                    r="64"
                    stroke="#7F5D39"
                    stroke-width="8"
                    stroke-dasharray="402.12 402.12"
                    stroke-dashoffset="351.86"
                    stroke-linecap="butt"
                  ></circle>
                </g>

                <g class="pencil__eraser" transform="rotate(-90 100 100) translate(49 0)">
                  <g class="pencil__eraser-skew">
                    <rect x="100" y="85" width="26" height="18" fill="#D9D1C6"></rect>
                    <rect x="126" y="85" width="10" height="18" fill="#CFC6BA"></rect>
                    <rect x="136" y="85" width="8" height="18" fill="#E6DED3"></rect>
                  </g>
                </g>

                <g class="pencil__point" transform="rotate(-90 100 100) translate(49 -30)">
                  <polygon points="100,100 118,92 118,108" fill="#F2A12B"></polygon>
                  <polygon points="118,92 128,100 118,108" fill="#111111"></polygon>
                </g>
              </g>
            </svg>
          </div>
        </body>
      </html>
    `;
  }, [loaderSize]);

  return (
    <Pressable style={styles.pressable} onPress={handleSkip}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ImageBackground source={BG_IMAGE_UNIQUE_V1} style={styles.background} resizeMode="cover">
        <View style={styles.overlay}>
          <Animated.View
            style={[
              styles.centerCard,
              {
                width: cardWidth,
                height: cardHeight,
                borderRadius: isSmallScreen ? 24 : 30,
                padding: isVerySmallScreen ? 10 : isSmallScreen ? 12 : 16,
                opacity: cardOpacity,
                transform: [{ scale: cardScale }, { translateY: cardTranslateY }],
              },
            ]}
          >
            <Animated.View
              pointerEvents={phase === 'web' ? 'auto' : 'none'}
              style={[
                styles.webLayer,
                {
                  opacity: webOpacity,
                },
              ]}
            >
              <View style={styles.webWrap}>
                <WebView
                  originWhitelist={['*']}
                  source={{ html: loaderHtml }}
                  style={styles.webview}
                  containerStyle={styles.webviewContainer}
                  scrollEnabled={false}
                  bounces={false}
                  overScrollMode="never"
                  javaScriptEnabled
                  domStorageEnabled
                  showsHorizontalScrollIndicator={false}
                  showsVerticalScrollIndicator={false}
                  androidLayerType={Platform.OS === 'android' ? 'hardware' : undefined}
                  mixedContentMode="always"
                  onLoadEnd={handleWebLoaded}
                />
              </View>
            </Animated.View>

            <Animated.View
              pointerEvents={phase === 'image' ? 'auto' : 'none'}
              style={[
                styles.imageLayer,
                {
                  opacity: imageOpacity,
                },
              ]}
            >
              <View style={styles.imageWrap}>
                <Animated.Image
                  source={CENTER_IMAGE_UNIQUE_V1}
                  resizeMode="contain"
                  style={{
                    width: imageSize,
                    height: imageSize,
                    opacity: imageOpacity,
                    transform: [{ scale: imageScale }, { translateY: imageTranslateY }],
                  }}
                />
              </View>
            </Animated.View>

            {!webReady && phase === 'web' && <View style={styles.webFallback} />}
          </Animated.View>
        </View>
      </ImageBackground>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0,0,0,0.20)',
  },
  centerCard: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(18,18,18,0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  webLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  imageLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  webWrap: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#d9d9d9',
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: '#d9d9d9',
  },
  webview: {
    flex: 1,
    width: '100%',
    backgroundColor: '#d9d9d9',
  },
  imageWrap: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  webFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#d9d9d9',
  },
});