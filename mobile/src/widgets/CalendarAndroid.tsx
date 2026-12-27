import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { CalendarWidgetData } from './calendarData';

function TamilCalendar(props: CalendarWidgetData) {
  'widget';
  return (
    <Column modifiers={[fillMaxSize(), background('#101624'), paddingAll(12), openURL('vinnoli://calendar')]}>
      <Text color="#FFD38A">விண்ணொளி</Text>
      <Text color="#FFFFFF">{props.tamilDate ?? 'செயலியைத் திறக்கவும்'}</Text>
      {props.panchangam ? <Text maxLines={1} color="#E0E8FA">{props.panchangam}</Text> : null}
      {props.rahu ? <Text maxLines={1} color="#E0E8FA">{props.rahu}</Text> : null}
      {props.date ? <Text maxLines={1} color="#BEC8E0">{[props.city, props.date].filter(Boolean).join(' · ')}</Text> : null}
    </Column>
  );
}

export default createWidget('TamilCalendarAndroid', TamilCalendar);
