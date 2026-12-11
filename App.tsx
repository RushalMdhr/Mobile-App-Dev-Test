import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

const WHEEL_ITEM_HEIGHT = 44;

type TimeWheelProps = {
  label: string;
  count: number;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
};

function TimeWheel({ label, count, value, disabled, onChange }: TimeWheelProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  const scrollToValue = (nextValue: number) => {
    scrollRef.current?.scrollTo({
      y: nextValue * WHEEL_ITEM_HEIGHT,
      animated: true,
    });
  };

  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <View style={styles.wheelViewport}>
        <ScrollView
          ref={scrollRef}
          contentOffset={{ x: 0, y: value * WHEEL_ITEM_HEIGHT }}
          contentContainerStyle={styles.wheelContent}
          decelerationRate="fast"
          onMomentumScrollEnd={(event) => {
            const index = Math.round(
              event.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT,
            );
            onChange(Math.max(0, Math.min(count - 1, index)));
          }}
          nestedScrollEnabled
          scrollEnabled={!disabled}
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
        >
          <View style={styles.wheelSpacer} />
          {Array.from({ length: count }, (_, index) => (
            <Pressable
              accessibilityLabel={`${label} ${String(index).padStart(2, '0')}`}
              disabled={disabled}
              key={index}
              onPress={() => scrollToValue(index)}
              style={styles.wheelItem}
            >
              <Text
                style={[
                  styles.wheelNumber,
                  index === value && styles.wheelNumberSelected,
                ]}
              >
                {String(index).padStart(2, '0')}
              </Text>
            </Pressable>
          ))}
          <View style={styles.wheelSpacer} />
        </ScrollView>
        <View pointerEvents="none" style={styles.wheelSelection} />
      </View>
    </View>
  );
}

export default function App() {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(1);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState('');
  const [endAt, setEndAt] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(60);
  const [completed, setCompleted] = useState(false);
  const [notificationId, setNotificationId] = useState<string | null>(null);
  const [notificationScheduled, setNotificationScheduled] = useState(false);

  useEffect(() => {
    if (endAt === null) return;

    const updateRemaining = () => {
      const nextRemaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemainingSeconds(nextRemaining);

      if (nextRemaining === 0) {
        setEndAt(null);
        setNotificationId(null);
        setNotificationScheduled(false);
        setCompleted(true);
      }
    };

    updateRemaining();
    const intervalId = setInterval(updateRemaining, 250);
    return () => clearInterval(intervalId);
  }, [endAt]);

  const startTimer = async () => {
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds < 1 || totalSeconds > 24 * 60 * 60) {
      Alert.alert('Check the time', 'Choose a duration from 1 second to 24 hours.');
      return;
    }

    const reminder = message.trim() || 'Your timer is finished.';
    setNotificationScheduled(false);

    if (Platform.OS !== 'web') {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('reminders', {
            name: 'Reminders',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            sound: 'default',
          });
        }

        let permission = await Notifications.getPermissionsAsync();
        if (!permission.granted) {
          permission = await Notifications.requestPermissionsAsync();
        }

        if (!permission.granted) {
          Alert.alert(
            'Notifications are turned off',
            'The timer will still run while the app is open. Allow notifications to receive your reminder while the app is in the background.',
          );
        } else {
          const scheduledId = await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Your reminder',
              body: reminder,
              sound: 'default',
              ...(Platform.OS === 'android' ? { channelId: 'reminders' } : {}),
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: totalSeconds,
              repeats: false,
            },
          });
          setNotificationId(scheduledId);
          setNotificationScheduled(true);
        }
      } catch (error) {
        Alert.alert(
          'Could not set the reminder',
          error instanceof Error
            ? `${error.message}\n\nThe countdown will still run, but no phone notification was scheduled.`
            : 'The countdown will still run, but no phone notification was scheduled.',
        );
      }
    }

    setCompleted(false);
    setRemainingSeconds(totalSeconds);
    setEndAt(Date.now() + totalSeconds * 1000);
  };

  const cancelTimer = async () => {
    if (notificationId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
      } catch (error) {
        Alert.alert(
          'Could not cancel the reminder',
          error instanceof Error
            ? `${error.message}\n\nThe scheduled notification may still appear.`
            : 'The scheduled notification may still appear.',
        );
        return;
      }
    }

    setNotificationId(null);
    setNotificationScheduled(false);
    setEndAt(null);
    setCompleted(false);
    setRemainingSeconds(0);
  };

  const isRunning = endAt !== null;
  const displaySeconds =
    isRunning || completed ? remainingSeconds : hours * 3600 + minutes * 60 + seconds;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>⏱</Text>
            </View>
            <Text style={styles.eyebrow}>A LITTLE NUDGE</Text>
            <Text style={styles.title}>Set a reminder</Text>
            <Text style={styles.subtitle}>
              Choose when, add a message, and let us keep track.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>TIME FROM NOW</Text>
            <View style={styles.timerFace}>
              <Text style={styles.timerText}>{formatTime(displaySeconds)}</Text>
              <Text style={styles.timerCaption}>
                {completed ? 'TIME IS UP' : isRunning ? 'TIME REMAINING' : 'HOURS : MINUTES : SECONDS'}
              </Text>
            </View>

            <View style={styles.wheels}>
              <TimeWheel
                count={25}
                disabled={isRunning}
                label="HOURS"
                onChange={setHours}
                value={hours}
              />
              <TimeWheel
                count={60}
                disabled={isRunning}
                label="MINUTES"
                onChange={setMinutes}
                value={minutes}
              />
              <TimeWheel
                count={60}
                disabled={isRunning}
                label="SECONDS"
                onChange={setSeconds}
                value={seconds}
              />
            </View>

            <Text style={styles.inputLabel}>Your message</Text>
            <TextInput
              accessibilityLabel="Reminder message"
              editable={!isRunning}
              maxLength={120}
              onChangeText={setMessage}
              placeholder="e.g. Take the cookies out of the oven"
              placeholderTextColor="#9299A8"
              style={[styles.input, styles.messageInput, isRunning && styles.disabledInput]}
              value={message}
            />

            {isRunning ? (
              <Pressable
                accessibilityRole="button"
                onPress={cancelTimer}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
              >
                <Text style={styles.cancelButtonText}>Cancel reminder</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={startTimer}
                style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
              >
                <Text style={styles.startButtonText}>
                  {completed ? 'Set another reminder' : 'Start timer'}
                </Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.footer}>
            {completed
              ? message.trim() || 'Your timer is finished.'
              : isRunning
                ? notificationScheduled
                  ? 'Notification scheduled. Put the app in the background to test it.'
                  : Platform.OS === 'web'
                    ? 'Phone notifications work on Android and iOS, not in the browser.'
                    : 'No phone notification was scheduled. Check notification permission in Settings.'
                : 'For a quick test, set seconds to 5, tap Start timer, then put the app in the background.'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F5F9',
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 44,
    paddingBottom: 28,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 54,
    height: 54,
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: '#E4EAFE',
  },
  logoText: {
    fontSize: 26,
  },
  eyebrow: {
    color: '#5969B8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    marginTop: 8,
    color: '#1C2436',
    fontSize: 30,
    fontWeight: '700',
  },
  subtitle: {
    maxWidth: 280,
    marginTop: 8,
    color: '#71798A',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  card: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#26334D',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  sectionLabel: {
    color: '#8890A0',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  wheels: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 22,
  },
  wheelColumn: {
    flex: 1,
  },
  wheelLabel: {
    marginBottom: 8,
    color: '#8890A0',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  wheelViewport: {
    height: WHEEL_ITEM_HEIGHT * 3,
    overflow: 'hidden',
    borderRadius: 13,
    backgroundColor: '#F5F6FC',
  },
  wheelContent: {
    alignItems: 'center',
  },
  wheelSpacer: {
    height: WHEEL_ITEM_HEIGHT,
  },
  wheelItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: WHEEL_ITEM_HEIGHT,
  },
  wheelNumber: {
    color: '#A1A7B4',
    fontSize: 19,
    fontVariant: ['tabular-nums'],
  },
  wheelNumberSelected: {
    color: '#29345C',
    fontWeight: '700',
  },
  wheelSelection: {
    position: 'absolute',
    top: WHEEL_ITEM_HEIGHT,
    right: 0,
    left: 0,
    height: WHEEL_ITEM_HEIGHT,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#DDE2F1',
  },
  timerFace: {
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 23,
    paddingVertical: 17,
    borderRadius: 18,
    backgroundColor: '#F5F6FC',
  },
  timerText: {
    color: '#29345C',
    fontSize: 43,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    letterSpacing: 1,
  },
  timerCaption: {
    marginTop: 6,
    color: '#9097AA',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  inputLabel: {
    marginBottom: 8,
    color: '#3A4355',
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    marginBottom: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E5E8EF',
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    color: '#1C2436',
    fontSize: 15,
  },
  messageInput: {
    marginBottom: 22,
  },
  disabledInput: {
    backgroundColor: '#F7F8FA',
    color: '#7C8494',
  },
  startButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: '#5869C5',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    borderWidth: 1,
    borderColor: '#E2E5EC',
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
  },
  cancelButtonText: {
    color: '#596274',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  footer: {
    marginTop: 21,
    color: '#7A8292',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
