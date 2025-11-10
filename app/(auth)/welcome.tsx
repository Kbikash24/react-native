import { StyleSheet, Text, TouchableOpacity, View, Image, Animated } from 'react-native'
import React, { useEffect, useRef } from 'react'
import ScreenWrapper from '@/components/ScreenWrapper'
import Typo from '@/components/Typo'
import { colors, spacingX, spacingY } from '@/constants/theme'
import { verticalScale } from '@/utils/style'
import Button from '@/components/Button'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'

const Welcome = () => {
  const router = useRouter();
  
  // Animation values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useRef(new Animated.Value(-20)).current;
  
  const imageScale = useRef(new Animated.Value(0.8)).current;
  const imageOpacity = useRef(new Animated.Value(0)).current;
  const imageRotate = useRef(new Animated.Value(0)).current;
  
  const footerTranslateY = useRef(new Animated.Value(100)).current;
  const footerOpacity = useRef(new Animated.Value(0)).current;
  
  const badgeScale = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const descOpacity = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(0.9)).current;
  
  const glowPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Sequence of animations
    Animated.parallel([
      // Header animation
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(headerTranslateY, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      
      // Image animation
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.spring(imageScale, {
            toValue: 1,
            tension: 40,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.timing(imageOpacity, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ]),
      
      // Footer animation
      Animated.sequence([
        Animated.delay(400),
        Animated.parallel([
          Animated.spring(footerTranslateY, {
            toValue: 0,
            tension: 50,
            friction: 9,
            useNativeDriver: true,
          }),
          Animated.timing(footerOpacity, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    // Footer content animations
    Animated.sequence([
      Animated.delay(600),
      Animated.stagger(150, [
        Animated.spring(badgeScale, {
          toValue: 1,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(descOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(buttonScale, {
          toValue: 1,
          tension: 60,
          friction: 7,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Continuous glow pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1.2,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Header with Sign In */}
        <Animated.View 
          style={[
            styles.header,
            {
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }]
            }
          ]}
        >
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={() => router.push('/login')}
            activeOpacity={0.7}
          >
            <Typo size={16} fontWeight="600" style={{ color: colors.primary }}>
              Sign in
            </Typo>
          </TouchableOpacity>
        </Animated.View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Animated.View 
            style={[
              styles.imageContainer,
              {
                opacity: imageOpacity,
                transform: [{ scale: imageScale }]
              }
            ]}
          >
            <Animated.View 
              style={[
                styles.imageGlow,
                {
                  transform: [{ scale: glowPulse }]
                }
              ]} 
            />
            <Image
              source={require('../../assets/images/3d-Photoroom.png')}
              style={styles.welcomeImage}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* Enhanced Footer Section */}
        <Animated.View 
          style={[
            styles.footer,
            {
              opacity: footerOpacity,
              transform: [{ translateY: footerTranslateY }]
            }
          ]}
        >
          <LinearGradient
            colors={[colors.neutral900, colors.neutral900]}
            style={styles.footerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            {/* Decorative Top Border */}
            <View style={styles.decorativeBorder} />
            
            <View style={styles.footerContent}>
              {/* Badge */}
              <Animated.View 
                style={[
                  styles.badge,
                  {
                    transform: [{ scale: badgeScale }]
                  }
                ]}
              >
                <Typo size={12} fontWeight="600" style={{ color: colors.primary }}>
                  ⭐ TRUSTED BY THOUSANDS
                </Typo>
              </Animated.View>

              <Animated.View style={{ opacity: titleOpacity }}>
                <Typo 
                  size={32} 
                  fontWeight="800" 
                  style={{ color: colors.white, marginBottom: verticalScale(12), textAlign: 'center' }}
                >
                  Excellence in{'\n'}Education
                </Typo>
              </Animated.View>
              
              <Animated.View style={{ opacity: descOpacity }}>
                <Typo 
                  size={15} 
                  color={colors.neutral400} 
                  textProps={{ textAlign: 'center' }} 
                  style={{ marginBottom: verticalScale(28), paddingHorizontal: spacingX._20, lineHeight: 22 }}
                >
                  Join us on a journey to academic excellence with personalized learning, expert guidance, and unwavering support.
                </Typo>
              </Animated.View>

              <Animated.View 
                style={[
                  styles.buttonContainer,
                  {
                    transform: [{ scale: buttonScale }]
                  }
                ]}
              >
                <Button onPress={() => { router.push('/register') }}>
                  <Typo size={18} fontWeight="700" style={{ letterSpacing: 0.5 }}>
                    Get Started →
                  </Typo>
                </Button>
              </Animated.View>
            </View>
          </LinearGradient>
        </Animated.View>
      </View>
    </ScreenWrapper>
  )
}

export default Welcome

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
  },

  header: {
    paddingTop: spacingY._5,
    paddingHorizontal: spacingX._20,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },

  loginButton: {
    paddingHorizontal: spacingX._10,
    paddingVertical: spacingY._5,
    borderRadius: 20,
    backgroundColor: colors.neutral100,
  },

  heroSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacingX._20,
  },

  imageContainer: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
  },

  imageGlow: {
    position: 'absolute',
    width: '70%',
    height: '70%',
    backgroundColor: colors.primary,
    opacity: 0.1,
    borderRadius: 200,
    bottom: 0,
  },

  welcomeImage: {
    width: "100%",
    height: verticalScale(280),
  },

  statsContainer: {
    flexDirection: 'row',
    gap: spacingX._15,
    marginTop: verticalScale(30),
  },

  statCard: {
    backgroundColor: colors.white,
    paddingHorizontal: spacingX._20,
    paddingVertical: spacingY._15,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },

  footer: {
    overflow: 'hidden',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },

  footerGradient: {
    paddingTop: verticalScale(32),
    paddingBottom: verticalScale(40),
  },

  decorativeBorder: {
    position: 'absolute',
    top: 0,
    left: '25%',
    right: '25%',
    borderRadius: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },

  footerContent: {
    alignItems: 'center',
  },

  badge: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: spacingX._15,
    paddingVertical: spacingY._5,
    borderRadius: 20,
    marginBottom: verticalScale(16),
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },

  buttonContainer: {
    width: '100%',
    paddingHorizontal: spacingX._25,
    gap: spacingY._12,
  },

  secondaryButton: {
    alignItems: 'center',
    paddingVertical: spacingY._12,
  },
});