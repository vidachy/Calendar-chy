import { isTimeInQuietHours, timesOverlap } from './dateUtils';
import {
  CalendarDefinition,
  CalendarState,
  EventRecord,
  MemberId,
  NotificationItem,
  RoleId,
} from './types';

export function isCalendarVisibleToRole(cal: CalendarDefinition, role: RoleId): boolean {
  if (role === 'visitor') {
    return cal.visibleToVisitor && cal.visibility === 'public';
  }
  const memberId = role as MemberId;
  if (cal.visibility === 'public') return true;
  if (cal.ownerId === memberId) return true;
  return cal.memberIds.includes(memberId);
}

export function getVisibleCalendars(state: CalendarState): CalendarDefinition[] {
  return state.calendars.filter((cal) => isCalendarVisibleToRole(cal, state.currentRole));
}

export function isEventVisibleToRole(
  event: EventRecord,
  role: RoleId,
  calendars: CalendarDefinition[]
): boolean {
  if (role === 'visitor') {
    return event.isPublic && !event.privateOwnerOnly;
  }
  const memberId = role as MemberId;
  if (event.privateOwnerOnly && event.organiserId !== memberId) {
    return false;
  }
  if (event.isPublic) return true;
  // Visible if any linked calendar is visible to the current role
  return event.calendarLinks.some((link) => {
    const cal = calendars.find((c) => c.id === link.calendarId);
    if (!cal) return false;
    return isCalendarVisibleToRole(cal, role);
  });
}

export function getVisibleEvents(
  state: CalendarState,
  respectFilter = true
): EventRecord[] {
  const visibleCalIds = new Set(
    getVisibleCalendars(state)
      .filter((cal) => !respectFilter || state.activeCalendarFilterIds[cal.id] !== false)
      .map((cal) => cal.id)
  );

  return state.events
    .filter((evt) => isEventVisibleToRole(evt, state.currentRole, state.calendars))
    .filter((evt) => {
      if (!respectFilter) return true;
      // If visitor, only show if linked calendar is public and checked
      return evt.calendarLinks.some((link) => visibleCalIds.has(link.calendarId));
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
}

export function getVisibleLinksForEvent(
  event: EventRecord,
  role: RoleId,
  calendars: CalendarDefinition[]
) {
  return event.calendarLinks
    .map((link) => ({
      link,
      calendar: calendars.find((c) => c.id === link.calendarId),
    }))
    .filter(
      (entry): entry is { link: EventRecord['calendarLinks'][number]; calendar: CalendarDefinition } =>
        Boolean(entry.calendar && isCalendarVisibleToRole(entry.calendar, role))
    );
}

export function canSeeFamilyCoordination(
  event: EventRecord,
  role: RoleId,
  calendars: CalendarDefinition[]
): boolean {
  if (role === 'visitor' || !event.familyCoordination) return false;
  const familyCalId = event.familyCoordination.calendarId;
  const isLinkedToFamily = event.calendarLinks.some((l) => l.calendarId === familyCalId);
  if (!isLinkedToFamily) return false;
  const familyCal = calendars.find((c) => c.id === familyCalId);
  if (!familyCal) return false;
  return familyCal.memberIds.includes(role as MemberId);
}

export function canSeeVolunteerRoster(event: EventRecord, role: RoleId): boolean {
  if (role === 'visitor') return false;
  if (!event.volunteerMeta) return false;
  return role === 'alex' || role === 'nora';
}

export function isCoordinatorRole(role: RoleId): boolean {
  return role === 'nora';
}

export function getOwnerPrivateConflicts(
  event: EventRecord,
  state: CalendarState
): EventRecord[] {
  if (state.currentRole === 'visitor') return [];
  const memberId = state.currentRole as MemberId;
  if (event.isCancelled) return [];

  return state.events.filter((other) => {
    if (other.id === event.id) return false;
    if (other.isCancelled) return false;
    if (!other.privateOwnerOnly || other.organiserId !== memberId) return false;
    if (other.date !== event.date) return false;
    return timesOverlap(event.startTime, event.endTime, other.startTime, other.endTime);
  });
}

export function getSeatCounts(event: EventRecord): { taken: number; free: number; total: number } {
  const fc = event.familyCoordination;
  if (!fc) return { taken: 0, free: 0, total: 0 };
  const taken = Object.values(fc.rsvps).filter((r) => r.needsSeat && r.status !== 'cannot').length;
  const total = fc.seatCapacity;
  return { taken, free: Math.max(0, total - taken), total };
}

export function getNotificationsForRole(state: CalendarState): NotificationItem[] {
  const role = state.currentRole;
  return state.notifications.filter((n) => {
    if (!n.recipientIds.includes(role)) return false;
    // Never leak non-public calendar events to visitor
    if (role === 'visitor') return false;
    if (n.eventId) {
      const evt = state.events.find((e) => e.id === n.eventId);
      if (evt && !isEventVisibleToRole(evt, role, state.calendars)) return false;
    }
    return true;
  });
}

export function getUnreadCountForRole(state: CalendarState): number {
  const items = getNotificationsForRole(state);
  const quietActive =
    state.reminderSettings.quietHoursEnabled &&
    isTimeInQuietHours(
      state.simulatedNowTime,
      state.reminderSettings.quietStart,
      state.reminderSettings.quietEnd
    );
  return items.filter((n) => {
    if (n.readBy[state.currentRole]) return false;
    if (quietActive && !n.isUrgent) return false;
    return true;
  }).length;
}

export function isQuietHoursCurrentlyActive(state: CalendarState): boolean {
  if (!state.reminderSettings.quietHoursEnabled) return false;
  return isTimeInQuietHours(
    state.simulatedNowTime,
    state.reminderSettings.quietStart,
    state.reminderSettings.quietEnd
  );
}

export function getEventAttentionSummary(
  event: EventRecord,
  state: CalendarState
): {
  needsConfirmation: boolean;
  hasUncoveredRole: boolean;
  hasPrivateConflict: boolean;
  isMoved: boolean;
  isCancelled: boolean;
} {
  const showFamily = canSeeFamilyCoordination(event, state.currentRole, state.calendars);
  const showRoster = canSeeVolunteerRoster(event, state.currentRole);
  const conflicts = getOwnerPrivateConflicts(event, state);

  return {
    needsConfirmation: Boolean(showFamily && event.familyCoordination?.departureNeedsConfirmation),
    hasUncoveredRole: Boolean(
      showRoster &&
        !event.isCancelled &&
        event.volunteerMeta?.assignments.some((a) => a.status === 'uncovered' || a.status === 'declined')
    ),
    hasPrivateConflict: conflicts.length > 0,
    isMoved: Boolean(event.movedFromTime),
    isCancelled: event.isCancelled,
  };
}
