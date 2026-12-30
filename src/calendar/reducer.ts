import { SIMULATED_TODAY, addDays, addMonths, getStartOfWeek } from './dateUtils';
import { getLanguageMeta } from './i18n';
import { createInitialState, PEOPLE } from './seed';
import {
  CalendarState,
  CalendarSymbolId,
  CalendarViewMode,
  EventRecord,
  Language,
  MemberId,
  NotificationItem,
  ReminderSettings,
  RoleId,
  RsvpStatus,
  TravelMode,
  VolunteerRoleKey,
} from './types';

export type CalendarAction =
  | { type: 'SET_ROLE'; role: RoleId }
  | { type: 'SET_LANGUAGE'; language: Language }
  | { type: 'TOGGLE_RTL' }
  | { type: 'SET_VIEW'; view: CalendarViewMode }
  | { type: 'SELECT_DATE'; date: string }
  | { type: 'NAVIGATE_PERIOD'; direction: -1 | 1 }
  | { type: 'GO_TODAY' }
  | { type: 'SELECT_EVENT'; eventId: string | null }
  | { type: 'TOGGLE_CALENDAR_FILTER'; calendarId: string }
  | { type: 'SHOW_ALL_CALENDARS' }
  | { type: 'RESET_DEMO' }
  | { type: 'CLEAR_FEEDBACK' }
  | { type: 'LINK_EVENT_TO_CALENDAR'; eventId: string; calendarId: string }
  | { type: 'UPDATE_RSVP'; eventId: string; memberId: MemberId; status: RsvpStatus }
  | { type: 'UPDATE_TRAVEL_MODE'; eventId: string; memberId: MemberId; travelMode: TravelMode }
  | { type: 'TOGGLE_SEAT'; eventId: string; memberId: MemberId }
  | { type: 'UPDATE_MEETING_SPOT'; eventId: string; spot: string }
  | { type: 'CONFIRM_DEPARTURE'; eventId: string; memberId: MemberId }
  | { type: 'SHIFT_DEPARTURE'; eventId: string; time: string }
  | { type: 'TOGGLE_BRING_ITEM'; eventId: string; itemId: string; memberId: MemberId }
  | { type: 'ADD_BRING_ITEM'; eventId: string; label: string; memberId: MemberId }
  | { type: 'SIMULATE_MOVE_BREAKFAST' }
  | { type: 'RESPOND_VOLUNTEER_ROLE'; eventId: string; role: VolunteerRoleKey; status: 'confirmed' | 'declined' }
  | { type: 'ASSIGN_VOLUNTEER_ROLE'; eventId: string; role: VolunteerRoleKey; memberId: MemberId }
  | { type: 'TOGGLE_CANCEL_EVENT'; eventId: string }
  | {
      type: 'CREATE_CALENDAR';
      name: string;
      symbol: CalendarSymbolId;
      color: string;
      softBg: string;
      textColor: string;
      isSensitive: boolean;
    }
  | {
      type: 'CREATE_EVENT';
      title: string;
      calendarId: string;
      date: string;
      startTime: string;
      endTime: string;
      location: string;
      note: string;
      privateOwnerOnly: boolean;
    }
  | { type: 'INVITE_MEMBER'; calendarId: string; memberId: MemberId }
  | { type: 'ACCEPT_INVITE'; calendarId: string; memberId: MemberId }
  | { type: 'REVOKE_INVITE'; calendarId: string; memberId: MemberId }
  | { type: 'MEMBER_LEAVE_CALENDAR'; calendarId: string; memberId: MemberId }
  | { type: 'MARK_NOTIFICATION_READ'; notificationId: string }
  | { type: 'MARK_ALL_NOTIFICATIONS_READ' }
  | { type: 'UPDATE_REMINDER_SETTINGS'; patch: Partial<ReminderSettings> }
  | { type: 'SET_SIMULATED_CLOCK'; hhmm: string };

let idCounter = 100;
const nextId = (prefix: string) => `${prefix}-${++idCounter}`;

function pushNotificationDeduped(
  notifications: NotificationItem[],
  item: NotificationItem
): NotificationItem[] {
  if (item.dedupeKey && notifications.some((n) => n.dedupeKey === item.dedupeKey)) {
    return notifications;
  }
  return [item, ...notifications];
}

export function calendarReducer(state: CalendarState, action: CalendarAction): CalendarState {
  switch (action.type) {
    case 'SET_ROLE':
      return {
        ...state,
        currentRole: action.role,
        uiFeedback: {
          text: {
            en: `Viewing as ${PEOPLE[action.role]?.name ?? action.role}`,
            de: `Ansicht als ${PEOPLE[action.role]?.name ?? action.role}`,
          },
          tone: 'info',
        },
      };

    case 'SET_LANGUAGE': {
      const meta = getLanguageMeta(action.language);
      return { ...state, language: action.language, rtlTest: meta.dir === 'rtl' };
    }

    case 'TOGGLE_RTL':
      return { ...state, rtlTest: !state.rtlTest };

    case 'SET_VIEW':
      return { ...state, activeView: action.view };

    case 'SELECT_DATE':
      return {
        ...state,
        selectedDate: action.date,
        weekStartDate: getStartOfWeek(action.date),
        monthAnchor: `${action.date.slice(0, 7)}-01`,
      };

    case 'NAVIGATE_PERIOD': {
      if (state.activeView === 'month') {
        const nextMonth = addMonths(state.monthAnchor, action.direction);
        return {
          ...state,
          monthAnchor: nextMonth,
          selectedDate: nextMonth,
          weekStartDate: getStartOfWeek(nextMonth),
        };
      }
      const deltaDays = 7 * action.direction;
      const nextWeekStart = addDays(state.weekStartDate, deltaDays);
      const nextSelected = addDays(state.selectedDate, deltaDays);
      return {
        ...state,
        weekStartDate: nextWeekStart,
        selectedDate: nextSelected,
        monthAnchor: `${nextSelected.slice(0, 7)}-01`,
      };
    }

    case 'GO_TODAY':
      return {
        ...state,
        selectedDate: SIMULATED_TODAY,
        weekStartDate: getStartOfWeek(SIMULATED_TODAY),
        monthAnchor: '2027-01-01',
      };

    case 'SELECT_EVENT':
      return { ...state, selectedEventId: action.eventId };

    case 'TOGGLE_CALENDAR_FILTER':
      return {
        ...state,
        activeCalendarFilterIds: {
          ...state.activeCalendarFilterIds,
          [action.calendarId]: state.activeCalendarFilterIds[action.calendarId] === false ? true : false,
        },
      };

    case 'SHOW_ALL_CALENDARS': {
      const next: Record<string, boolean> = {};
      for (const c of state.calendars) next[c.id] = true;
      return { ...state, activeCalendarFilterIds: next };
    }

    case 'RESET_DEMO': {
      const fresh = createInitialState();
      return {
        ...fresh,
        language: state.language,
        rtlTest: state.rtlTest,
        activeView: state.activeView,
        uiFeedback: {
          text: {
            en: 'Sample data reset to Monday 11 January 2027.',
            de: 'Beispieldaten auf Montag, 11. Januar 2027 zurückgesetzt.',
          },
          tone: 'success',
        },
      };
    }

    case 'CLEAR_FEEDBACK':
      return { ...state, uiFeedback: null };

    case 'LINK_EVENT_TO_CALENDAR': {
      const actor = state.currentRole === 'visitor' ? 'alex' : (state.currentRole as MemberId);
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId) return evt;
        if (evt.calendarLinks.some((l) => l.calendarId === action.calendarId)) return evt;
        const cal = state.calendars.find((c) => c.id === action.calendarId);
        if (!cal) return evt;

        const isFamily = action.calendarId === 'cal-family';
        const isPersonal = action.calendarId === 'cal-personal';
        return {
          ...evt,
          calendarLinks: [
            ...evt.calendarLinks,
            {
              calendarId: action.calendarId,
              note: isFamily
                ? {
                    en: 'Private family plan: meet at South Gate bike racks (09:20 departure, 2 seats in car).',
                    de: 'Privater Familienplan: Treffpunkt Südtor-Fahrradständer (Abfahrt 09:20, 2 Plätze frei).',
                  }
                : isPersonal
                  ? {
                      en: 'My private reminder note — never shared with Family or Garden Association.',
                      de: 'Meine private Erinnerungsnotiz — nie mit Familie oder Verein geteilt.',
                    }
                  : {
                      en: 'Added as a linked occurrence.',
                      de: 'Als verknüpfter Termin hinzugefügt.',
                    },
              audienceLabel: isFamily
                ? { en: 'Family members only', de: 'Nur Familienmitglieder' }
                : isPersonal
                  ? { en: 'Only you (private)', de: 'Nur du (privat)' }
                  : { en: cal.name.en, de: cal.name.de },
              addedBy: actor,
            },
          ],
        };
      });

      const targetCal = state.calendars.find((c) => c.id === action.calendarId);
      return {
        ...state,
        events,
        activeCalendarFilterIds: {
          ...state.activeCalendarFilterIds,
          [action.calendarId]: true,
        },
        uiFeedback: {
          text: {
            en: `Linked as one single occurrence in ${targetCal?.name.en ?? 'calendar'}. Separate notes preserved.`,
            de: `Als ein einziger Termin in ${targetCal?.name.de ?? 'Kalender'} verknüpft. Getrennte Notizen bleiben erhalten.`,
          },
          tone: 'success',
        },
      };
    }

    case 'UPDATE_RSVP': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        const fc = evt.familyCoordination;
        const existing = fc.rsvps[action.memberId] ?? {
          memberId: action.memberId,
          status: 'none' as RsvpStatus,
          travelMode: 'undecided' as TravelMode,
          needsSeat: false,
          updatedAt: SIMULATED_TODAY,
        };
        const releaseSeatIfCannot = action.status === 'cannot' ? false : existing.needsSeat;
        return {
          ...evt,
          familyCoordination: {
            ...fc,
            rsvps: {
              ...fc.rsvps,
              [action.memberId]: {
                ...existing,
                status: action.status,
                needsSeat: releaseSeatIfCannot,
                updatedAt: SIMULATED_TODAY,
              },
            },
          },
        };
      });
      return { ...state, events };
    }

    case 'UPDATE_TRAVEL_MODE': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        const fc = evt.familyCoordination;
        const existing = fc.rsvps[action.memberId] ?? {
          memberId: action.memberId,
          status: 'none' as RsvpStatus,
          travelMode: 'undecided' as TravelMode,
          needsSeat: false,
          updatedAt: SIMULATED_TODAY,
        };
        return {
          ...evt,
          familyCoordination: {
            ...fc,
            rsvps: {
              ...fc.rsvps,
              [action.memberId]: {
                ...existing,
                travelMode: action.travelMode,
                updatedAt: SIMULATED_TODAY,
              },
            },
          },
        };
      });
      return { ...state, events };
    }

    case 'TOGGLE_SEAT': {
      let blocked = false;
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        const fc = evt.familyCoordination;
        const existing = fc.rsvps[action.memberId] ?? {
          memberId: action.memberId,
          status: 'going' as RsvpStatus,
          travelMode: 'together' as TravelMode,
          needsSeat: false,
          updatedAt: SIMULATED_TODAY,
        };

        if (existing.needsSeat) {
          return {
            ...evt,
            familyCoordination: {
              ...fc,
              rsvps: {
                ...fc.rsvps,
                [action.memberId]: { ...existing, needsSeat: false, updatedAt: SIMULATED_TODAY },
              },
            },
          };
        }

        const currentTaken = Object.values(fc.rsvps).filter(
          (r) => r.needsSeat && r.status !== 'cannot'
        ).length;

        if (currentTaken >= fc.seatCapacity) {
          blocked = true;
          return evt;
        }

        return {
          ...evt,
          familyCoordination: {
            ...fc,
            rsvps: {
              ...fc.rsvps,
              [action.memberId]: {
                ...existing,
                status: existing.status === 'cannot' ? 'going' : existing.status,
                needsSeat: true,
                updatedAt: SIMULATED_TODAY,
              },
            },
          },
        };
      });

      return {
        ...state,
        events,
        uiFeedback: blocked
          ? {
              text: {
                en: 'All available seats are taken. Overbooking is blocked.',
                de: 'Alle verfügbaren Plätze sind belegt. Überbuchen ist gesperrt.',
              },
              tone: 'warning',
            }
          : state.uiFeedback,
      };
    }

    case 'UPDATE_MEETING_SPOT': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        return {
          ...evt,
          familyCoordination: {
            ...evt.familyCoordination,
            meetingSpot: action.spot,
          },
        };
      });
      return { ...state, events };
    }

    case 'CONFIRM_DEPARTURE': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        const fc = evt.familyCoordination;
        const set = new Set([...fc.departureConfirmedBy, action.memberId]);
        return {
          ...evt,
          familyCoordination: {
            ...fc,
            departureNeedsConfirmation: false,
            departureConfirmedBy: Array.from(set),
          },
        };
      });
      return {
        ...state,
        events,
        uiFeedback: {
          text: {
            en: 'Departure time confirmed.',
            de: 'Abfahrtszeit bestätigt.',
          },
          tone: 'success',
        },
      };
    }

    case 'SHIFT_DEPARTURE': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        const fc = evt.familyCoordination;
        return {
          ...evt,
          familyCoordination: {
            ...fc,
            departureTime: action.time,
            departureNeedsConfirmation: false,
            departureConfirmedBy: [state.currentRole === 'visitor' ? 'alex' : (state.currentRole as MemberId)],
          },
          changeHistory: [
            ...evt.changeHistory,
            {
              en: `Family departure updated to ${action.time} (private).`,
              de: `Familien-Abfahrt auf ${action.time} geändert (privat).`,
            },
          ],
        };
      });
      return { ...state, events };
    }

    case 'TOGGLE_BRING_ITEM': {
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        return {
          ...evt,
          familyCoordination: {
            ...evt.familyCoordination,
            bringItems: evt.familyCoordination.bringItems.map((item) => {
              if (item.id !== action.itemId) return item;
              if (item.claimedBy === action.memberId) {
                return { ...item, claimedBy: null };
              }
              if (item.claimedBy === null) {
                return { ...item, claimedBy: action.memberId };
              }
              return item;
            }),
          },
        };
      });
      return { ...state, events };
    }

    case 'ADD_BRING_ITEM': {
      const clean = action.label.trim();
      if (!clean) return state;
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.familyCoordination) return evt;
        return {
          ...evt,
          familyCoordination: {
            ...evt.familyCoordination,
            bringItems: [
              ...evt.familyCoordination.bringItems,
              { id: nextId('bring'), label: clean, claimedBy: action.memberId },
            ],
          },
        };
      });
      return { ...state, events };
    }

    case 'SIMULATE_MOVE_BREAKFAST': {
      if (state.breakfastMoved) return state;
      let movedEvt: EventRecord | undefined;

      const events = state.events.map((evt) => {
        if (evt.id !== 'evt-family-breakfast') return evt;
        const oldRange = `${evt.startTime}–${evt.endTime}`;
        const updated: EventRecord = {
          ...evt,
          startTime: '11:00',
          endTime: '13:00',
          movedFromTime: oldRange,
          changeHistory: [
            {
              en: `Organiser moved event from ${oldRange} to 11:00–13:00. Updated once across all linked calendars.`,
              de: `Veranstaltung von ${oldRange} auf 11:00–13:00 verschoben. Einmal über alle verknüpften Kalender aktualisiert.`,
            },
            ...evt.changeHistory,
          ],
          familyCoordination: evt.familyCoordination
            ? {
                ...evt.familyCoordination,
                // Keep 09:20 departure unchanged and flag for confirmation!
                departureNeedsConfirmation: true,
                departureConfirmedBy: [],
              }
            : undefined,
        };
        movedEvt = updated;
        return updated;
      });

      let notifications = state.notifications;
      if (movedEvt) {
        // Exactly ONE change notice per affected member (deduped by key!)
        const affectedMembers: RoleId[] = ['alex', 'maya', 'nora'];
        for (const memberId of affectedMembers) {
          notifications = pushNotificationDeduped(notifications, {
            id: nextId('notif'),
            recipientIds: [memberId],
            category: 'urgent-change',
            isUrgent: true,
            createdAt: '2027-01-11 09:15',
            eventId: 'evt-family-breakfast',
            calendarId: 'cal-garden',
            dedupeKey: `breakfast-moved-1100-${memberId}`,
            genericTitle: {
              en: 'Urgent time change',
              de: 'Dringende Zeitänderung',
            },
            genericBody: {
              en: 'An event in your calendar moved to a new time.',
              de: 'Ein Termin in deinem Kalender wurde verschoben.',
            },
            detailTitle: {
              en: 'Winter Breakfast moved to 11:00–13:00',
              de: 'Winterfrühstück auf 11:00–13:00 verschoben',
            },
            detailBody:
              memberId === 'alex'
                ? {
                    en: 'Updated once across linked calendars. Family departure is still 09:20 (needs confirmation). Check your calendar for a private conflict.',
                    de: 'Einmal über verknüpfte Kalender aktualisiert. Familien-Abfahrt bleibt bei 09:20 (Bestätigung nötig). Prüfe deinen Kalender auf einen privaten Konflikt.',
                  }
                : {
                    en: 'Updated once across linked calendars. Family departure is still 09:20 and needs confirmation.',
                    de: 'Einmal über verknüpfte Kalender aktualisiert. Familien-Abfahrt bleibt bei 09:20 und braucht Bestätigung.',
                  },
            readBy: {},
          });
        }
      }

      return {
        ...state,
        events,
        notifications,
        breakfastMoved: true,
        uiFeedback: {
          text: {
            en: 'Breakfast moved to 11:00–13:00 once. Departure stays 09:20 for confirmation; 1 notice sent per affected member.',
            de: 'Frühstück einmal auf 11:00–13:00 verschoben. Abfahrt bleibt zur Bestätigung bei 09:20; 1 Mitteilung je Person.',
          },
          tone: 'warning',
        },
      };
    }

    case 'RESPOND_VOLUNTEER_ROLE': {
      const actor = state.currentRole === 'visitor' ? null : (state.currentRole as MemberId);
      if (!actor) return state;

      let declinedRoleName = '';
      let targetDate = '';

      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.volunteerMeta) return evt;
        targetDate = evt.date;
        return {
          ...evt,
          volunteerMeta: {
            ...evt.volunteerMeta,
            assignments: evt.volunteerMeta.assignments.map((a) => {
              if (a.role !== action.role) return a;
              if (a.memberId !== actor) return a;
              if (action.status === 'declined') {
                declinedRoleName = a.role;
                return {
                  ...a,
                  memberId: null,
                  status: 'uncovered' as const,
                  updatedAt: SIMULATED_TODAY,
                };
              }
              return {
                ...a,
                status: 'confirmed' as const,
                updatedAt: SIMULATED_TODAY,
              };
            }),
          },
        };
      });

      let notifications = state.notifications;
      if (declinedRoleName) {
        notifications = pushNotificationDeduped(notifications, {
          id: nextId('notif'),
          recipientIds: ['nora'],
          category: 'roster',
          isUrgent: true,
          createdAt: '2027-01-11 09:20',
          eventId: action.eventId,
          calendarId: 'cal-garden',
          genericTitle: {
            en: 'Urgent roster update',
            de: 'Dringende Änderung im Helfer-Plan',
          },
          genericBody: {
            en: 'One volunteer role is now uncovered.',
            de: 'Eine Aufgabe ist nun unbesetzt.',
          },
          detailTitle: {
            en: `${PEOPLE[actor]?.name ?? actor} declined ${declinedRoleName} · ${targetDate}`,
            de: `${PEOPLE[actor]?.name ?? actor} hat ${declinedRoleName} abgelehnt · ${targetDate}`,
          },
          detailBody: {
            en: 'Open the Wednesday lunch occurrence to assign a replacement.',
            de: 'Öffne den Mittwoch-Termin, um eine Vertretung einzuteilen.',
          },
          readBy: {},
        });
      }

      return {
        ...state,
        events,
        notifications,
        uiFeedback: {
          text:
            action.status === 'confirmed'
              ? { en: 'Assignment confirmed.', de: 'Aufgabe bestätigt.' }
              : {
                  en: 'Assignment declined — role marked uncovered and coordinator notified.',
                  de: 'Aufgabe abgelehnt — als unbesetzt markiert und Koordination benachrichtigt.',
                },
          tone: action.status === 'confirmed' ? 'success' : 'warning',
        },
      };
    }

    case 'ASSIGN_VOLUNTEER_ROLE': {
      let targetDate = '';
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId || !evt.volunteerMeta) return evt;
        targetDate = evt.date;
        return {
          ...evt,
          volunteerMeta: {
            ...evt.volunteerMeta,
            assignments: evt.volunteerMeta.assignments.map((a) =>
              a.role === action.role
                ? {
                    ...a,
                    memberId: action.memberId,
                    status: 'pending' as const,
                    updatedAt: SIMULATED_TODAY,
                  }
                : a
            ),
          },
          changeHistory: [
            {
              en: `Coordinator assigned ${PEOPLE[action.memberId]?.name ?? action.memberId} to ${action.role}.`,
              de: `Koordination hat ${PEOPLE[action.memberId]?.name ?? action.memberId} für ${action.role} eingeteilt.`,
            },
            ...evt.changeHistory,
          ],
        };
      });

      const notifications = pushNotificationDeduped(state.notifications, {
        id: nextId('notif'),
        recipientIds: [action.memberId],
        category: 'roster',
        isUrgent: false,
        createdAt: '2027-01-11 09:22',
        eventId: action.eventId,
        calendarId: 'cal-garden',
        genericTitle: {
          en: 'Volunteer roster update',
          de: 'Aktualisierung im Helfer-Plan',
        },
        genericBody: {
          en: 'You have a role request to confirm.',
          de: 'Du hast eine neue Aufgaben-Anfrage.',
        },
        detailTitle: {
          en: `Assigned to ${action.role} · ${targetDate}`,
          de: `Eingeteilt für ${action.role} · ${targetDate}`,
        },
        detailBody: {
          en: 'Open Community Wednesday Lunch to confirm or decline.',
          de: 'Öffne das Gemeinschafts-Mittagessen zum Bestätigen oder Ablehnen.',
        },
        readBy: {},
      });

      return {
        ...state,
        events,
        notifications,
        uiFeedback: {
          text: {
            en: `${PEOPLE[action.memberId]?.name ?? action.memberId} assigned (pending confirmation).`,
            de: `${PEOPLE[action.memberId]?.name ?? action.memberId} eingeteilt (Antwort offen).`,
          },
          tone: 'success',
        },
      };
    }

    case 'TOGGLE_CANCEL_EVENT': {
      let nowCancelled = false;
      let eventDate = '';
      const events = state.events.map((evt) => {
        if (evt.id !== action.eventId) return evt;
        nowCancelled = !evt.isCancelled;
        eventDate = evt.date;
        return {
          ...evt,
          isCancelled: nowCancelled,
          cancellationReason: nowCancelled
            ? {
                en: 'Single date cancelled due to kitchen maintenance. Following Wednesdays remain active.',
                de: 'Einzeltermin wegen Küchenwartung abgesagt. Die nächsten Mittwoche finden statt.',
              }
            : undefined,
          changeHistory: [
            nowCancelled
              ? {
                  en: `Date ${evt.date} cancelled. Next week remains active.`,
                  de: `Termin am ${evt.date} abgesagt. Nächste Woche bleibt bestehen.`,
                }
              : {
                  en: `Date ${evt.date} restored.`,
                  de: `Termin am ${evt.date} wiederhergestellt.`,
                },
            ...evt.changeHistory,
          ],
        };
      });

      const notifications = pushNotificationDeduped(state.notifications, {
        id: nextId('notif'),
        recipientIds: ['alex', 'nora'],
        category: 'cancellation',
        isUrgent: true,
        createdAt: '2027-01-11 09:30',
        eventId: action.eventId,
        calendarId: 'cal-garden',
        genericTitle: {
          en: nowCancelled ? 'Urgent cancellation' : 'Event restored',
          de: nowCancelled ? 'Dringende Absage' : 'Termin wiederhergestellt',
        },
        genericBody: {
          en: nowCancelled
            ? 'One scheduled community date was cancelled.'
            : 'One cancelled community date was restored.',
          de: nowCancelled
            ? 'Ein geplanter Gemeinschaftstermin wurde abgesagt.'
            : 'Ein abgesagter Termin findet wieder statt.',
        },
        detailTitle: {
          en: nowCancelled
            ? `Cancelled: Lunch on ${eventDate}`
            : `Restored: Lunch on ${eventDate}`,
          de: nowCancelled
            ? `Abgesagt: Mittagessen am ${eventDate}`
            : `Wiederhergestellt: Mittagessen am ${eventDate}`,
        },
        detailBody: {
          en: 'Only this single Wednesday occurrence changed. Next Wednesday remains scheduled.',
          de: 'Nur dieser einzelne Mittwoch wurde geändert. Der nächste Mittwoch bleibt geplant.',
        },
        readBy: {},
      });

      return {
        ...state,
        events,
        notifications,
        uiFeedback: {
          text: nowCancelled
            ? {
                en: `Cancelled ${eventDate} only. The next Wednesday remains active.`,
                de: `Nur ${eventDate} abgesagt. Der nächste Mittwoch bleibt bestehen.`,
              }
            : { en: `Restored ${eventDate}.`, de: `${eventDate} wiederhergestellt.` },
          tone: nowCancelled ? 'warning' : 'success',
        },
      };
    }

    case 'CREATE_CALENDAR': {
      const owner = state.currentRole === 'visitor' ? 'alex' : (state.currentRole as MemberId);
      const id = nextId('cal-custom');
      const newCal = {
        id,
        name: { en: action.name.trim(), de: action.name.trim() },
        description: {
          en: action.isSensitive
            ? 'Private calendar with sensitive notes or aid interests. Never auto-shared.'
            : 'Private calendar created by owner.',
          de: action.isSensitive
            ? 'Privater Kalender mit sensiblen Notizen oder Hilfethemen. Wird nie automatisch geteilt.'
            : 'Privater Kalender.',
        },
        symbol: action.symbol,
        color: action.color,
        softBg: action.softBg,
        textColor: action.textColor,
        ownerId: owner,
        visibility: 'private' as const,
        isSensitivePersonal: action.isSensitive,
        memberIds: [owner],
        invites: [],
        leftMemberIds: [],
        visibleToVisitor: false,
      };
      return {
        ...state,
        calendars: [...state.calendars, newCal],
        activeCalendarFilterIds: {
          ...state.activeCalendarFilterIds,
          [id]: true,
        },
        uiFeedback: {
          text: {
            en: `Private calendar "${newCal.name.en}" created.`,
            de: `Privater Kalender „${newCal.name.de}“ erstellt.`,
          },
          tone: 'success',
        },
      };
    }

    case 'CREATE_EVENT': {
      const actor = state.currentRole === 'visitor' ? 'alex' : (state.currentRole as MemberId);
      const cal = state.calendars.find((c) => c.id === action.calendarId);
      if (!cal) return state;
      const newId = nextId('evt-custom');
      const newEvent: EventRecord = {
        id: newId,
        title: { en: action.title.trim(), de: action.title.trim() },
        date: action.date,
        startTime: action.startTime,
        endTime: action.endTime,
        location: {
          en: action.location.trim() || 'Not specified',
          de: action.location.trim() || 'Nicht angegeben',
        },
        description: {
          en: action.note.trim() || 'Created in this local prototype.',
          de: action.note.trim() || 'In diesem lokalen Prototyp erstellt.',
        },
        kind: action.privateOwnerOnly ? 'private-personal' : 'standard',
        organiserId: actor,
        isPublic: cal.visibility === 'public' && !action.privateOwnerOnly,
        isCancelled: false,
        privateOwnerOnly: action.privateOwnerOnly,
        sensitiveTag: action.privateOwnerOnly
          ? { en: 'Private owner-only', de: 'Streng privat' }
          : undefined,
        changeHistory: [],
        calendarLinks: [
          {
            calendarId: action.calendarId,
            note: {
              en: action.note.trim() || 'No note added yet.',
              de: action.note.trim() || 'Noch keine Notiz.',
            },
            audienceLabel: action.privateOwnerOnly
              ? { en: 'Only you (owner)', de: 'Nur du (Eigentum)' }
              : cal.visibility === 'public'
                ? { en: 'Public & members', de: 'Öffentlich & Mitglieder' }
                : { en: `${cal.name.en} members`, de: `Mitglieder ${cal.name.de}` },
            addedBy: actor,
          },
        ],
      };

      return {
        ...state,
        events: [...state.events, newEvent],
        selectedDate: action.date,
        weekStartDate: getStartOfWeek(action.date),
        monthAnchor: `${action.date.slice(0, 7)}-01`,
        selectedEventId: newId,
        activeCalendarFilterIds: {
          ...state.activeCalendarFilterIds,
          [action.calendarId]: true,
        },
        uiFeedback: {
          text: {
            en: `Event "${newEvent.title.en}" saved to ${cal.name.en}.`,
            de: `Termin „${newEvent.title.de}“ in ${cal.name.de} gespeichert.`,
          },
          tone: 'success',
        },
      };
    }

    case 'INVITE_MEMBER': {
      const actor = state.currentRole === 'visitor' ? 'alex' : (state.currentRole as MemberId);
      const calendars = state.calendars.map((cal) => {
        if (cal.id !== action.calendarId) return cal;
        if (cal.memberIds.includes(action.memberId)) return cal;
        const filteredInvites = cal.invites.filter((i) => i.memberId !== action.memberId);
        return {
          ...cal,
          invites: [
            ...filteredInvites,
            {
              memberId: action.memberId,
              status: 'pending' as const,
              invitedBy: actor,
              invitedAt: SIMULATED_TODAY,
            },
          ],
          leftMemberIds: cal.leftMemberIds.filter((id) => id !== action.memberId),
        };
      });

      const cal = state.calendars.find((c) => c.id === action.calendarId);
      const notifications = pushNotificationDeduped(state.notifications, {
        id: nextId('notif'),
        recipientIds: [action.memberId],
        category: 'invite',
        isUrgent: false,
        createdAt: '2027-01-11 09:35',
        calendarId: action.calendarId,
        genericTitle: {
          en: 'New calendar invitation',
          de: 'Neue Kalendereinladung',
        },
        genericBody: {
          en: 'You received a calendar sharing invitation.',
          de: 'Du hast eine Kalendereinladung erhalten.',
        },
        detailTitle: {
          en: `Invited to ${cal?.name.en ?? 'calendar'}`,
          de: `Eingeladen zu ${cal?.name.de ?? 'Kalender'}`,
        },
        detailBody: {
          en: 'Open Sharing & access to accept or revoke.',
          de: 'Öffne Freigaben & Zugriff zum Annehmen oder Ablehnen.',
        },
        readBy: {},
      });

      return {
        ...state,
        calendars,
        notifications,
        uiFeedback: {
          text: {
            en: `Invited ${PEOPLE[action.memberId]?.name ?? action.memberId}.`,
            de: `${PEOPLE[action.memberId]?.name ?? action.memberId} eingeladen.`,
          },
          tone: 'success',
        },
      };
    }

    case 'ACCEPT_INVITE': {
      const calendars = state.calendars.map((cal) => {
        if (cal.id !== action.calendarId) return cal;
        const memberSet = new Set([...cal.memberIds, action.memberId]);
        return {
          ...cal,
          memberIds: Array.from(memberSet),
          invites: cal.invites.map((i) =>
            i.memberId === action.memberId ? { ...i, status: 'accepted' as const } : i
          ),
          leftMemberIds: cal.leftMemberIds.filter((id) => id !== action.memberId),
        };
      });
      return {
        ...state,
        calendars,
        uiFeedback: {
          text: {
            en: `${PEOPLE[action.memberId]?.name ?? action.memberId} accepted access.`,
            de: `${PEOPLE[action.memberId]?.name ?? action.memberId} hat den Zugriff angenommen.`,
          },
          tone: 'success',
        },
      };
    }

    case 'REVOKE_INVITE': {
      const calendars = state.calendars.map((cal) => {
        if (cal.id !== action.calendarId) return cal;
        return {
          ...cal,
          memberIds: cal.memberIds.filter((id) => id !== action.memberId || id === cal.ownerId),
          invites: cal.invites.map((i) =>
            i.memberId === action.memberId ? { ...i, status: 'revoked' as const } : i
          ),
        };
      });
      return {
        ...state,
        calendars,
        uiFeedback: {
          text: {
            en: `Access revoked for ${PEOPLE[action.memberId]?.name ?? action.memberId}.`,
            de: `Zugriff für ${PEOPLE[action.memberId]?.name ?? action.memberId} entzogen.`,
          },
          tone: 'warning',
        },
      };
    }

    case 'MEMBER_LEAVE_CALENDAR': {
      const calendars = state.calendars.map((cal) => {
        if (cal.id !== action.calendarId) return cal;
        if (cal.ownerId === action.memberId) return cal;
        return {
          ...cal,
          memberIds: cal.memberIds.filter((id) => id !== action.memberId),
          invites: cal.invites.filter((i) => i.memberId !== action.memberId),
          leftMemberIds: Array.from(new Set([...cal.leftMemberIds, action.memberId])),
        };
      });

      // Clean up volunteer roles if leaving the garden association
      const events =
        action.calendarId === 'cal-garden'
          ? state.events.map((evt) => {
              if (!evt.volunteerMeta) return evt;
              return {
                ...evt,
                volunteerMeta: {
                  ...evt.volunteerMeta,
                  assignments: evt.volunteerMeta.assignments.map((a) =>
                    a.memberId === action.memberId
                      ? { ...a, memberId: null, status: 'uncovered' as const }
                      : a
                  ),
                },
              };
            })
          : state.events;

      return {
        ...state,
        calendars,
        events,
        uiFeedback: {
          text: {
            en: `${PEOPLE[action.memberId]?.name ?? action.memberId} left the calendar. Private access removed.`,
            de: `${PEOPLE[action.memberId]?.name ?? action.memberId} hat den Kalender verlassen. Privater Zugriff entfernt.`,
          },
          tone: 'warning',
        },
      };
    }

    case 'MARK_NOTIFICATION_READ': {
      const notifications = state.notifications.map((n) =>
        n.id === action.notificationId
          ? { ...n, readBy: { ...n.readBy, [state.currentRole]: true } }
          : n
      );
      return { ...state, notifications };
    }

    case 'MARK_ALL_NOTIFICATIONS_READ': {
      const notifications = state.notifications.map((n) =>
        n.recipientIds.includes(state.currentRole)
          ? { ...n, readBy: { ...n.readBy, [state.currentRole]: true } }
          : n
      );
      return { ...state, notifications };
    }

    case 'UPDATE_REMINDER_SETTINGS':
      return {
        ...state,
        reminderSettings: {
          ...state.reminderSettings,
          ...action.patch,
        },
      };

    case 'SET_SIMULATED_CLOCK':
      return { ...state, simulatedNowTime: action.hhmm };

    default:
      return state;
  }
}
