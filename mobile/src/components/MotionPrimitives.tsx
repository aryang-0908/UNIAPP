import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((val) => {
      if (mounted) setReduced(Boolean(val));
    });
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (val) => {
      setReduced(Boolean(val));
    });
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

/**
 * Translated directly from Figma TextStagger (node 5:10 & 5:54):
 * WORD grouping, LEFT_RIGHT order, cubic-bezier(0, 0, 0.58, 1),
 * bottom +distance -> 0, opacity 0 -> 1.
 */
export function TextStagger({
  text,
  style,
  staggerMs = 125,
  durationMs = 300,
  distance = 12,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
  staggerMs?: number;
  durationMs?: number;
  distance?: number;
}) {
  const reduced = useReducedMotion();
  const words = React.useMemo(() => text.split(' '), [text]);
  const anims = useRef<Animated.Value[]>([]);

  if (anims.current.length !== words.length) {
    anims.current = words.map(() => new Animated.Value(reduced ? 1 : 0));
  }

  useEffect(() => {
    if (reduced) {
      anims.current.forEach((v) => v.setValue(1));
      return;
    }
    anims.current.forEach((v) => v.setValue(0));
    const animations = anims.current.map((val, idx) =>
      Animated.timing(val, {
        toValue: 1,
        duration: durationMs,
        delay: idx * staggerMs,
        easing: Easing.bezier(0, 0, 0.58, 1),
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    Animated.parallel(animations).start();
  }, [text, reduced, durationMs, staggerMs]);

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
      {words.map((word, idx) => {
        const val = anims.current[idx];
        const translateY = val.interpolate({
          inputRange: [0, 1],
          outputRange: [distance, 0],
        });
        return (
          <Animated.View
            key={`${idx}-${word}`}
            style={{
              opacity: val,
              transform: [{ translateY }],
              marginRight: idx < words.length - 1 ? 5 : 0,
            }}
          >
            <Text style={style}>{word}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

/**
 * Translated from Figma manual keyframes (5:21 AuthCard, 5:78..5:102 QuickAccessTile, 5:113..5:118 PulseCard):
 * translateY: distance -> 0, opacity: 0 -> 1 with ease-out and optional stagger delay.
 */
export function AnimatedEntrance({
  children,
  delay = 0,
  duration = 380,
  distance = 18,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [delay, duration, reduced]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [distance, 0],
  });

  return (
    <Animated.View style={[{ opacity: progress, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

/**
 * Translated from Figma 3D keyframe tracks:
 * - mode="sway": VerifiedEduPreviewCard (5:14) rotateX 8deg->2deg, rotateY -12deg->10deg over 2.4s loop
 * - mode="settle": NextClassHeroCard (5:61) spring settle rotateX 14deg->4deg, rotateY -14deg->-6deg
 */
export function Floating3DCard({
  children,
  mode = 'settle',
  style,
}: {
  children: React.ReactNode;
  mode?: 'sway' | 'settle';
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      anim.setValue(mode === 'settle' ? 1 : 0.5);
      return;
    }
    if (mode === 'sway') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        tension: 48,
        friction: 8,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  }, [mode, reduced]);

  const rotateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: mode === 'sway' ? ['6deg', '1deg'] : ['12deg', '2deg'],
  });
  const rotateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: mode === 'sway' ? ['-7deg', '7deg'] : ['-10deg', '-2deg'],
  });
  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: mode === 'sway' ? [0.99, 1.01] : [0.95, 1],
  });

  return (
    <Animated.View
      style={[
        {
          transform: [{ perspective: 950 }, { rotateX }, { rotateY }, { scale }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Translated from Figma FlipPassPivot3D (5:156):
 * 2-sided interactive 3D card flip with perspective: 900, rotateY 0 <-> 180deg, backfaceVisibility: 'hidden'.
 */
export function FlipCard3D({
  front,
  back,
  height = 192,
}: {
  front: React.ReactNode;
  back: React.ReactNode;
  height?: number;
}) {
  const reduced = useReducedMotion();
  const [flipped, setFlipped] = React.useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;

  const toggle = () => {
    const next = !flipped;
    setFlipped(next);
    if (reduced) {
      flipAnim.setValue(next ? 180 : 0);
      return;
    }
    Animated.spring(flipAnim, {
      toValue: next ? 180 : 0,
      tension: 52,
      friction: 9,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [0, 0, 1, 1],
  });

  return (
    <Pressable onPress={toggle} style={{ height, width: '100%' }}>
      <Animated.View
        style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          opacity: frontOpacity,
          transform: [{ perspective: 900 }, { rotateY: frontRotateY }],
        }}
      >
        {front}
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          opacity: backOpacity,
          transform: [{ perspective: 900 }, { rotateY: backRotateY }],
        }}
      >
        {back}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Translated from Figma CountdownPill (5:64) & LoginCTA (5:47) scale pulse.
 */
export function ScalePulse({
  children,
  minScale = 1,
  maxScale = 1.05,
  style,
}: {
  children: React.ReactNode;
  minScale?: number;
  maxScale?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(minScale)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: maxScale,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(scale, {
          toValue: minScale,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, minScale, maxScale]);

  return <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>;
}

/**
 * Crisp deterministic SVG matrix QR code for Event QR Tickets & Digital Gym Passes.
 */
export function QRMatrixSvg({ token, size = 120 }: { token: string; size?: number }) {
  const gridSize = 11;
  const cell = size / gridSize;
  const cells: Array<{ x: number; y: number }> = [];

  let hash = 2166136261;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c >= gridSize - 3) || (r >= gridSize - 3 && c < 3);

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFinder(r, c)) {
        const edge =
          r === 0 ||
          r === 2 ||
          c === 0 ||
          c === 2 ||
          r === gridSize - 1 ||
          r === gridSize - 3 ||
          c === gridSize - 1 ||
          c === gridSize - 3 ||
          (r === 1 && c === 1) ||
          (r === 1 && c === gridSize - 2) ||
          (r === gridSize - 2 && c === 1);
        if (edge) cells.push({ x: c * cell, y: r * cell });
      } else {
        const bit = ((hash >>> ((r * gridSize + c) % 28)) ^ (r * 7 + c * 13)) & 1;
        if (bit === 1) cells.push({ x: c * cell, y: r * cell });
      }
    }
  }

  return (
    <View style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 12 }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {cells.map((pt, i) => (
          <Rect
            key={i}
            x={pt.x}
            y={pt.y}
            width={cell - 0.6}
            height={cell - 0.6}
            rx={1.5}
            fill="#0F172A"
          />
        ))}
      </Svg>
    </View>
  );
}
