import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { computePanchangam } from './PanchangEngine';

export default function PanchangCalendar({ observer }) {
  if (!observer) return null;

  return (
    <Calendar
      style={styles.calendar}
      theme={{
        calendarBackground: '#FFFBE6',
        textSectionTitleColor: '#800000',
        dayTextColor: '#4A0E0E',
        monthTextColor: '#800000',
        indicatorColor: '#D4AF37',
        textDayFontFamily: 'Poppins_400Regular',
        textMonthFontFamily: 'Poppins_700Bold',
        textDayHeaderFontFamily: 'Poppins_600SemiBold',
        selectedDayBackgroundColor: '#800000',
        selectedDayTextColor: '#D4AF37',
        todayTextColor: '#800000',
        arrowColor: '#800000',
      }}
      dayComponent={({ date, state }) => {
        if (state === 'disabled') {
          return (
            <View style={styles.dayBox}>
              <Text style={[styles.dateNum, { opacity: 0.2 }]}>{date.day}</Text>
            </View>
          );
        }

        let p = null;
        try {
          p = computePanchangam(
            new Date(date.dateString),
            observer.lat,
            observer.lng,
            observer.tz
          );
        } catch (_) {}

        const isShukla = p && p.tithi.paksha.includes('శుక్ల');

        return (
          <View style={[styles.dayBox, { backgroundColor: isShukla ? '#E3F2FD' : '#FFFBE6' }]}>
            <Text style={styles.dateNum}>{date.day}</Text>
            {p && (
              <View style={styles.infoContainer}>
                <Text style={styles.tithiText} numberOfLines={1}>
                  {p.tithi.name.substring(0, 6)}
                </Text>
                <Text style={styles.timeText}>
                  {p.tithi.endsAt !== '—' ? p.tithi.endsAt : ''}
                </Text>
                <Text style={styles.nakText} numberOfLines={1}>
                  {p.nakshatra.name.substring(0, 5)}
                </Text>
              </View>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  calendar: {
    borderBottomWidth: 1,
    borderBottomColor: '#D4AF37',
  },
  dayBox: {
    width: 52,
    height: 90,
    borderWidth: 0.5,
    borderColor: '#D4AF37',
    alignItems: 'center',
    paddingTop: 3,
    paddingHorizontal: 1,
  },
  dateNum: {
    fontSize: 18,
    fontFamily: 'Ramabhadra_400Regular',
    color: '#1A0000',
  },
  infoContainer: {
    alignItems: 'center',
    marginTop: 3,
    gap: 1,
  },
  tithiText: {
    fontSize: 9,
    fontFamily: 'HindGuntur_700Bold',
    color: '#800000',
  },
  timeText: {
    fontSize: 7.5,
    fontFamily: 'HindGuntur_400Regular',
    color: '#4A0E0E',
  },
  nakText: {
    fontSize: 8.5,
    fontFamily: 'HindGuntur_600SemiBold',
    color: '#2D0808',
    fontStyle: 'italic',
  },
});
