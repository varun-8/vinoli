import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { CalendarWidgetData } from './calendarData';

function TamilCalendar(props: CalendarWidgetData, environment: WidgetEnvironment) {
  'widget';
  const light = environment.colorScheme === 'light';
  const primary = light ? '#19172E' : '#F3F4FB';
  const muted = light ? '#545772' : '#A9B1C7';
  return (
    <Column modifiers={[fillMaxSize(), background(light ? '#F7F6FC' : '#191C2D'), paddingAll(12), openURL('vinnoli://calendar')]}>
      <Text maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }} color={light ? '#8A570C' : '#FFC35E'}>{props.heading ?? 'விண்ணொளி'}</Text>
      <Text maxLines={2} style={{ fontSize: 19, fontWeight: 'bold' }} color={primary}>{props.tamilDate ?? 'செயலியைத் திறக்கவும்'}</Text>
      {props.panchangam ? <Text maxLines={2} style={{ fontSize: 12 }} color={primary}>{props.panchangam}</Text> : null}
      {props.rahu ? <Text maxLines={1} style={{ fontSize: 12 }} color={primary}>{props.rahu}</Text> : null}
      {props.city ? <Text maxLines={1} style={{ fontSize: 11 }} color={muted}>{[props.city, props.date].filter(Boolean).join(' · ')}</Text> : null}
    </Column>
  );
}

export default createWidget('TamilCalendarAndroid', TamilCalendar);
