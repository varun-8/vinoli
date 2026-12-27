import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { CalendarWidgetData } from './calendarData';

function TamilCalendar(props: CalendarWidgetData) {
  'widget';
  return (
    <VStack alignment="leading" spacing={4} modifiers={[containerBackground('#101624', 'widget'), widgetURL('vinnoli://calendar')]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle('#FFD38A')]}>விண்ணொளி</Text>
      <Text modifiers={[font({ size: 20, weight: 'bold' }), foregroundStyle('#FFFFFF')]}>{props.tamilDate ?? 'செயலியைத் திறக்கவும்'}</Text>
      {props.panchangam ? <Text modifiers={[font({ size: 12 }), foregroundStyle('#E0E8FA')]}>{props.panchangam}</Text> : null}
      {props.rahu ? <Text modifiers={[font({ size: 12 }), foregroundStyle('#E0E8FA')]}>{props.rahu}</Text> : null}
      {props.date ? <Text modifiers={[font({ size: 11 }), foregroundStyle('#BEC8E0')]}>{[props.city, props.date].filter(Boolean).join(' · ')}</Text> : null}
    </VStack>
  );
}

export default createWidget('TamilCalendarIOS', TamilCalendar);
