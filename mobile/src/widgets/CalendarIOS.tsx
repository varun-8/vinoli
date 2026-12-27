import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, lineLimit, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { CalendarWidgetData } from './calendarData';

function TamilCalendar(props: CalendarWidgetData, environment: WidgetEnvironment) {
  'widget';
  const light = environment.colorScheme === 'light';
  const primary = light ? '#19172E' : '#F3F4FB';
  const muted = light ? '#545772' : '#A9B1C7';
  return (
    <VStack alignment="leading" spacing={4} modifiers={[containerBackground(light ? '#F7F6FC' : '#191C2D', 'widget'), widgetURL('vinnoli://calendar')]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(light ? '#8A570C' : '#FFC35E'), lineLimit(1)]}>{props.heading ?? 'விண்ணொளி'}</Text>
      <Text modifiers={[font({ size: 19, weight: 'bold' }), foregroundStyle(primary), lineLimit(2)]}>{props.tamilDate ?? 'செயலியைத் திறக்கவும்'}</Text>
      {props.panchangam ? <Text modifiers={[font({ size: 12 }), foregroundStyle(primary), lineLimit(2)]}>{props.panchangam}</Text> : null}
      {props.rahu ? <Text modifiers={[font({ size: 12 }), foregroundStyle(primary), lineLimit(1)]}>{props.rahu}</Text> : null}
      {props.city ? <Text modifiers={[font({ size: 11 }), foregroundStyle(muted), lineLimit(1)]}>{[props.city, props.date].filter(Boolean).join(' · ')}</Text> : null}
    </VStack>
  );
}

export default createWidget('TamilCalendarIOS', TamilCalendar);
