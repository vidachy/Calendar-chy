import React, { useEffect, useReducer, useState } from 'react';
import {
  formatMonthYear,
  formatWeekRangeLabel,
} from './calendar/dateUtils';
import { UI_COPY, getLanguageMeta, tText } from './calendar/i18n';
import {
  CalendarSymbol,
  IconChevronEnd,
  IconChevronStart,
  IconClose,
  IconPlus,
  IconShield,
} from './calendar/icons';
import { calendarReducer } from './calendar/reducer';
import {
  getEventAttentionSummary,
  getUnreadCountForRole,
  getVisibleCalendars,
  getVisibleEvents,
} from './calendar/selectors';
import { createInitialState } from './calendar/seed';
import { CalendarViewMode } from './calendar/types';
import { AgendaView } from './components/AgendaView';
import {
  AccessModal,
  CreateCalendarModal,
  CreateEventModal,
  NotificationsModal,
} from './components/CreateModals';
import { EventDrawer } from './components/EventDrawer';
import { MonthView } from './components/MonthView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WeekView } from './components/WeekView';

function initCalendarState() {
  const base = createInitialState();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
  return {
    ...base,
    activeView: (isMobile ? 'agenda' : 'week') as CalendarViewMode,
  };
}

export default function App() {
  const [state, dispatch] = useReducer(calendarReducer, undefined, initCalendarState);
  const [openModal, setOpenModal] = useState<
    null | 'create-event' | 'create-calendar' | 'access' | 'notifications'
  >(null);

  const lang = state.language;
  const langMeta = getLanguageMeta(lang);
  const dir = state.rtlTest ? 'rtl' : 'ltr';

  // Keep <html lang>, <html dir>, and font script in sync without losing state
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.documentElement.dataset.script = langMeta.script;
  }, [lang, dir, langMeta.script]);

  // Keyboard Escape support for drawer and modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openModal) setOpenModal(null);
        else if (state.selectedEventId) dispatch({ type: 'SELECT_EVENT', eventId: null });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openModal, state.selectedEventId]);

  const unreadCount = getUnreadCountForRole(state);
  const visibleCalendars = getVisibleCalendars(state);
  const visibleEvents = getVisibleEvents(state, false);

  const attentionCount = visibleEvents.filter((evt) => {
    const s = getEventAttentionSummary(evt, state);
    return s.needsConfirmation || s.hasUncoveredRole || s.hasPrivateConflict;
  }).length;

  const changedCount = visibleEvents.filter((evt) => {
    const s = getEventAttentionSummary(evt, state);
    return s.isMoved || s.isCancelled;
  }).length;

  const periodTitle =
    state.activeView === 'month'
      ? formatMonthYear(state.monthAnchor, lang)
      : formatWeekRangeLabel(state.weekStartDate, lang);

  const canCreate = state.currentRole !== 'visitor';

  const openBreakfastDemo = () => {
    dispatch({ type: 'SELECT_DATE', date: '2027-01-17' });
    dispatch({ type: 'SELECT_EVENT', eventId: 'evt-family-breakfast' });
  };

  const openVolunteerDemo = () => {
    dispatch({ type: 'SELECT_DATE', date: '2027-01-13' });
    dispatch({ type: 'SELECT_EVENT', eventId: 'evt-lunch-2027-01-13' });
  };

  return (
    <div
      dir={dir}
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--mc-ivory)', color: 'var(--mc-ink)' }}
    >
      <a href="#main-calendar" className="mc-skip-link">
        {tText(UI_COPY.skipToMain, lang)}
      </a>

      <TopBar
        state={state}
        unreadCount={unreadCount}
        onSetRole={(role) => dispatch({ type: 'SET_ROLE', role })}
        onSetLanguage={(language) => dispatch({ type: 'SET_LANGUAGE', language })}
        onToggleRtl={() => dispatch({ type: 'TOGGLE_RTL' })}
        onOpenNotifications={() => setOpenModal('notifications')}
        onResetDemo={() => {
          setOpenModal(null);
          dispatch({ type: 'RESET_DEMO' });
        }}
      />

      {/* Quiet transient status message (never uses window.alert) */}
      {state.uiFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 lg:px-6 py-2 border-b mc-hairline flex items-center justify-between gap-3 text-xs font-medium mc-animate-fade"
          style={{
            backgroundColor:
              state.uiFeedback.tone === 'warning'
                ? 'var(--mc-apricot-soft)'
                : state.uiFeedback.tone === 'success'
                  ? 'var(--mc-mint-soft)'
                  : 'var(--mc-surface)',
            color:
              state.uiFeedback.tone === 'warning'
                ? 'var(--mc-apricot-ink)'
                : 'var(--mc-ink)',
          }}
        >
          <span>{tText(state.uiFeedback.text, lang)}</span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'CLEAR_FEEDBACK' })}
            className="mc-interactive min-h-[36px] min-w-[36px] rounded flex items-center justify-center shrink-0 hover:opacity-75"
            aria-label={tText(UI_COPY.dismiss, lang)}
          >
            <IconClose size={15} />
          </button>
        </div>
      )}

      {/* Main 3-column desktop shell: Sidebar | Calendar Workspace | Event Drawer */}
      <div className="flex-1 flex min-h-0">
        <Sidebar
          state={state}
          onToggleCalendar={(calendarId) =>
            dispatch({ type: 'TOGGLE_CALENDAR_FILTER', calendarId })
          }
          onShowAllCalendars={() => dispatch({ type: 'SHOW_ALL_CALENDARS' })}
          onOpenCreateEvent={() => setOpenModal('create-event')}
          onOpenCreateCalendar={() => setOpenModal('create-calendar')}
          onOpenAccessModal={() => setOpenModal('access')}
          onOpenBreakfastDemo={openBreakfastDemo}
          onOpenVolunteerDemo={openVolunteerDemo}
          onMoveBreakfast={() => {
            dispatch({ type: 'SIMULATE_MOVE_BREAKFAST' });
            openBreakfastDemo();
          }}
        />

        <main
          id="main-calendar"
          className="flex-1 min-w-0 flex flex-col min-h-0"
        >
          {/* Calendar Toolbar */}
          <div
            className="px-4 lg:px-6 py-3 border-b mc-hairline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
            style={{ backgroundColor: 'var(--mc-surface)' }}
          >
            <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'NAVIGATE_PERIOD', direction: -1 })}
                  className="mc-interactive min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center border mc-hairline hover:bg-[#EFE9DC]"
                  style={{ color: 'var(--mc-ink)', backgroundColor: 'var(--mc-ivory)' }}
                  aria-label={tText(UI_COPY.previous, lang)}
                >
                  <IconChevronStart size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'GO_TODAY' })}
                  className="mc-interactive min-h-[44px] px-3 rounded-lg text-xs font-semibold border mc-hairline hover:bg-[#EFE9DC] whitespace-nowrap"
                  style={{ color: 'var(--mc-ink)', backgroundColor: 'var(--mc-ivory)' }}
                >
                  {tText(UI_COPY.simulatedTodayLabel, lang)}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'NAVIGATE_PERIOD', direction: 1 })}
                  className="mc-interactive min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center border mc-hairline hover:bg-[#EFE9DC]"
                  style={{ color: 'var(--mc-ink)', backgroundColor: 'var(--mc-ivory)' }}
                  aria-label={tText(UI_COPY.next, lang)}
                >
                  <IconChevronEnd size={18} />
                </button>
              </div>

              <h2
                className="mc-serif text-lg sm:text-xl font-semibold truncate ms-1 mc-tabular"
                style={{ color: 'var(--mc-ink)' }}
              >
                {periodTitle}
              </h2>
            </div>

            {/* Segmented view switch: Agenda / Week / Month */}
            <div
              className="flex items-center gap-1 p-1 rounded-lg self-start sm:self-auto shrink-0"
              style={{ backgroundColor: 'var(--mc-ivory-strong)' }}
              role="group"
              aria-label={tText(UI_COPY.viewLabel, lang)}
            >
              {(['agenda', 'week', 'month'] as const).map((viewKey) => {
                const active = state.activeView === viewKey;
                return (
                  <button
                    key={viewKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => dispatch({ type: 'SET_VIEW', view: viewKey })}
                    className="mc-interactive min-h-[40px] sm:min-h-[36px] px-3 rounded-md text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: active ? 'var(--mc-surface)' : 'transparent',
                      color: active ? 'var(--mc-teal)' : 'var(--mc-ink-muted)',
                      boxShadow: active ? '0 1px 2px rgba(21,63,61,0.08)' : 'none',
                    }}
                  >
                    {tText(UI_COPY[viewKey], lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10-second calm scan line: unboxed inline status summary */}
          {(attentionCount > 0 || changedCount > 0 || unreadCount > 0) && (
            <div
              className="px-4 lg:px-6 py-2 border-b mc-hairline flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
              style={{ backgroundColor: 'var(--mc-ivory)', color: 'var(--mc-ink-muted)' }}
            >
              {changedCount > 0 && (
                <span className="font-semibold" style={{ color: 'var(--mc-apricot-ink)' }}>
                  <span className="mc-tabular">{changedCount}</span>{' '}
                  {lang === 'de' ? 'geändert/abgesagt' : 'changed or cancelled'}
                </span>
              )}
              {attentionCount > 0 && (
                <span className="font-semibold" style={{ color: 'var(--mc-ink)' }}>
                  <span className="mc-tabular">{attentionCount}</span>{' '}
                  {tText(UI_COPY.summaryAttention, lang)}
                </span>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenModal('notifications')}
                  className="font-semibold underline underline-offset-4 hover:opacity-80"
                  style={{ color: 'var(--mc-teal)' }}
                >
                  <span className="mc-tabular">{unreadCount}</span>{' '}
                  {tText(UI_COPY.summaryUnread, lang)}
                </button>
              )}
            </div>
          )}

          {/* Mobile compact calendar filter strip + quick private calendar / access buttons */}
          <div
            className="lg:hidden px-3 py-2 border-b mc-hairline mc-scroll-x flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--mc-ivory)' }}
            aria-label={tText(UI_COPY.calendarsHeading, lang)}
          >
            {visibleCalendars.map((cal) => {
              const checked = state.activeCalendarFilterIds[cal.id] !== false;
              return (
                <button
                  key={cal.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() =>
                    dispatch({ type: 'TOGGLE_CALENDAR_FILTER', calendarId: cal.id })
                  }
                  className="mc-interactive min-h-[40px] px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: checked ? cal.softBg : 'transparent',
                    color: checked ? cal.textColor : 'var(--mc-ink-muted)',
                    borderColor: checked ? 'rgba(21,63,61,0.22)' : 'var(--mc-border)',
                    opacity: checked ? 1 : 0.72,
                  }}
                >
                  <CalendarSymbol symbol={cal.symbol} size={13} />
                  <span>{tText(cal.name, lang)}</span>
                </button>
              );
            })}

            {canCreate && (
              <>
                <button
                  type="button"
                  onClick={() => setOpenModal('create-calendar')}
                  className="mc-interactive min-h-[40px] px-2.5 rounded-lg border mc-hairline text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                  style={{ color: 'var(--mc-teal)', backgroundColor: 'var(--mc-surface)' }}
                >
                  <IconPlus size={14} />
                  <span>{lang === 'de' ? 'Kalender' : 'Calendar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenModal('access')}
                  className="mc-interactive min-h-[40px] px-2.5 rounded-lg border mc-hairline text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                  style={{ color: 'var(--mc-ink)', backgroundColor: 'var(--mc-surface)' }}
                >
                  <IconShield size={14} />
                  <span>{lang === 'de' ? 'Zugriff' : 'Access'}</span>
                </button>
              </>
            )}
          </div>

          {/* Active Calendar View */}
          {state.activeView === 'agenda' && (
            <AgendaView
              state={state}
              onSelectDate={(date) => dispatch({ type: 'SELECT_DATE', date })}
              onSelectEvent={(eventId) => dispatch({ type: 'SELECT_EVENT', eventId })}
              onShowAllCalendars={() => dispatch({ type: 'SHOW_ALL_CALENDARS' })}
            />
          )}
          {state.activeView === 'week' && (
            <WeekView
              state={state}
              onSelectDate={(date) => dispatch({ type: 'SELECT_DATE', date })}
              onSelectEvent={(eventId) => dispatch({ type: 'SELECT_EVENT', eventId })}
            />
          )}
          {state.activeView === 'month' && (
            <MonthView
              state={state}
              onSelectDate={(date) => dispatch({ type: 'SELECT_DATE', date })}
              onSelectEvent={(eventId) => dispatch({ type: 'SELECT_EVENT', eventId })}
            />
          )}
        </main>

        {/* Event Details Drawer (desktop docked / mobile bottom sheet) */}
        <EventDrawer
          state={state}
          onClose={() => dispatch({ type: 'SELECT_EVENT', eventId: null })}
          onSelectEvent={(eventId) => dispatch({ type: 'SELECT_EVENT', eventId })}
          onLinkEventToCalendar={(eventId, calendarId) =>
            dispatch({ type: 'LINK_EVENT_TO_CALENDAR', eventId, calendarId })
          }
          onUpdateRsvp={(eventId, memberId, status) =>
            dispatch({ type: 'UPDATE_RSVP', eventId, memberId, status })
          }
          onUpdateTravelMode={(eventId, memberId, travelMode) =>
            dispatch({ type: 'UPDATE_TRAVEL_MODE', eventId, memberId, travelMode })
          }
          onToggleSeat={(eventId, memberId) =>
            dispatch({ type: 'TOGGLE_SEAT', eventId, memberId })
          }
          onUpdateMeetingSpot={(eventId, spot) =>
            dispatch({ type: 'UPDATE_MEETING_SPOT', eventId, spot })
          }
          onConfirmDeparture={(eventId, memberId) =>
            dispatch({ type: 'CONFIRM_DEPARTURE', eventId, memberId })
          }
          onShiftDeparture={(eventId, time) =>
            dispatch({ type: 'SHIFT_DEPARTURE', eventId, time })
          }
          onToggleBringItem={(eventId, itemId, memberId) =>
            dispatch({ type: 'TOGGLE_BRING_ITEM', eventId, itemId, memberId })
          }
          onAddBringItem={(eventId, label, memberId) =>
            dispatch({ type: 'ADD_BRING_ITEM', eventId, label, memberId })
          }
          onSimulateMoveBreakfast={() => dispatch({ type: 'SIMULATE_MOVE_BREAKFAST' })}
          onRespondVolunteerRole={(eventId, role, status) =>
            dispatch({ type: 'RESPOND_VOLUNTEER_ROLE', eventId, role, status })
          }
          onAssignVolunteerRole={(eventId, role, memberId) =>
            dispatch({ type: 'ASSIGN_VOLUNTEER_ROLE', eventId, role, memberId })
          }
          onToggleCancelEvent={(eventId) =>
            dispatch({ type: 'TOGGLE_CANCEL_EVENT', eventId })
          }
        />
      </div>

      {/* Mobile Sticky Add Button (paired with pb-32 in AgendaView so last item is never covered) */}
      {canCreate && !state.selectedEventId && (
        <button
          type="button"
          onClick={() => setOpenModal('create-event')}
          className="lg:hidden mc-interactive fixed bottom-4 end-4 z-30 min-h-[48px] px-5 rounded-full text-sm font-semibold flex items-center gap-2"
          style={{
            backgroundColor: 'var(--mc-teal)',
            color: '#FFFDF8',
            boxShadow: '0 6px 20px rgba(0, 100, 92, 0.28)',
          }}
        >
          <IconPlus size={18} />
          <span>{tText(UI_COPY.addEvent, lang)}</span>
        </button>
      )}

      {/* Modals */}
      {openModal === 'create-event' && (
        <CreateEventModal
          state={state}
          onClose={() => setOpenModal(null)}
          onSubmit={(payload) => dispatch({ type: 'CREATE_EVENT', ...payload })}
        />
      )}

      {openModal === 'create-calendar' && (
        <CreateCalendarModal
          state={state}
          onClose={() => setOpenModal(null)}
          onSubmit={(payload) => dispatch({ type: 'CREATE_CALENDAR', ...payload })}
        />
      )}

      {openModal === 'access' && (
        <AccessModal
          state={state}
          onClose={() => setOpenModal(null)}
          onInvite={(calendarId, memberId) =>
            dispatch({ type: 'INVITE_MEMBER', calendarId, memberId })
          }
          onAccept={(calendarId, memberId) =>
            dispatch({ type: 'ACCEPT_INVITE', calendarId, memberId })
          }
          onRevoke={(calendarId, memberId) =>
            dispatch({ type: 'REVOKE_INVITE', calendarId, memberId })
          }
          onLeave={(calendarId, memberId) =>
            dispatch({ type: 'MEMBER_LEAVE_CALENDAR', calendarId, memberId })
          }
        />
      )}

      {openModal === 'notifications' && (
        <NotificationsModal
          state={state}
          onClose={() => setOpenModal(null)}
          onMarkRead={(notificationId) =>
            dispatch({ type: 'MARK_NOTIFICATION_READ', notificationId })
          }
          onMarkAllRead={() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' })}
          onOpenEvent={(eventId) => dispatch({ type: 'SELECT_EVENT', eventId })}
          onUpdateSettings={(patch) => dispatch({ type: 'UPDATE_REMINDER_SETTINGS', patch })}
          onSetClock={(hhmm) => dispatch({ type: 'SET_SIMULATED_CLOCK', hhmm })}
        />
      )}
    </div>
  );
}
