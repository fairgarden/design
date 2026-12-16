import { createMultipleTypes } from '@/functions/createTypes';
import { EventCalendar, AddToCalendar } from '@fairgarden/design/data/event-calendar';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  EventCalendar,
  AddToCalendar,
});

export const TypesEventCalendar = types;
export const TypesEventCalendarAdditional = AdditionalTypes;
