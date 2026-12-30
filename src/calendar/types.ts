export type RoleId = 'alex' | 'maya' | 'nora' | 'visitor';

export type MemberId = 'alex' | 'maya' | 'nora' | 'tomasz' | 'henrik' | 'berta';

export type Language = 'en' | 'de' | 'fa' | 'ckb' | 'kmr' | 'ar';

export type TextDirection = 'ltr' | 'rtl';

export interface LanguageMeta {
  code: Language;
  nativeName: string;
  englishName: string;
  shortCode: string;
  dir: TextDirection;
  script: 'latin' | 'arabic';
  intlLocale: string;
}

export type CalendarViewMode = 'agenda' | 'week' | 'month';

export type CalendarSymbolId = 'home' | 'leaf' | 'lock' | 'people' | 'star' | 'sun';

export type VolunteerRoleKey = 'keys' | 'kitchen' | 'collection' | 'backup';

export type RsvpStatus = 'going' | 'maybe' | 'cannot' | 'none';

export type TravelMode = 'together' | 'separately' | 'undecided';

export type VolunteerAssignmentStatus = 'confirmed' | 'pending' | 'declined' | 'uncovered';

/**
 * Localized text entry. `en` and `de` are required baselines; additional
 * languages (fa, ckb, kmr, ar, or future locales) can be supplied inline
 * or via the external translation pack in `src/calendar/locales/`.
 */
export interface BilingualText {
  en: string;
  de: string;
  fa?: string;
  ckb?: string;
  kmr?: string;
  ar?: string;
}

export interface Person {
  id: MemberId | 'visitor';
  name: string;
  shortLabel: BilingualText;
  roleSummary: BilingualText;
  isDemoRole: boolean;
  isAssociationMember: boolean;
  isFamilyMember: boolean;
}

export interface CalendarInvite {
  memberId: MemberId;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy: MemberId;
  invitedAt: string;
}

export interface CalendarDefinition {
  id: string;
  name: BilingualText;
  description: BilingualText;
  symbol: CalendarSymbolId;
  color: string;
  softBg: string;
  textColor: string;
  ownerId: MemberId;
  visibility: 'private' | 'shared' | 'public';
  isSensitivePersonal?: boolean;
  memberIds: MemberId[];
  invites: CalendarInvite[];
  leftMemberIds: MemberId[];
  visibleToVisitor: boolean;
}

export interface CalendarLink {
  calendarId: string;
  note: BilingualText;
  audienceLabel: BilingualText;
  addedBy: MemberId;
}

export interface MemberRsvp {
  memberId: MemberId;
  status: RsvpStatus;
  travelMode: TravelMode;
  needsSeat: boolean;
  updatedAt: string;
}

export interface BringItem {
  id: string;
  label: string;
  claimedBy: MemberId | null;
}

export interface FamilyCoordination {
  calendarId: string;
  meetingSpot: string;
  departureTime: string; // HH:MM
  departureNeedsConfirmation: boolean;
  departureConfirmedBy: MemberId[];
  seatCapacity: number;
  rsvps: Record<string, MemberRsvp>;
  bringItems: BringItem[];
  lastChangeNote?: BilingualText;
}

export interface VolunteerAssignment {
  role: VolunteerRoleKey;
  memberId: MemberId | null;
  status: VolunteerAssignmentStatus;
  updatedAt?: string;
}

export interface VolunteerMeta {
  seriesId: string;
  assignments: VolunteerAssignment[];
  internalNote: BilingualText;
}

export interface EventRecord {
  id: string;
  seriesId?: string;
  title: BilingualText;
  date: string; // YYYY-MM-DD (Europe/Vienna)
  startTime: string; // HH:MM 24h
  endTime: string; // HH:MM 24h
  location: BilingualText;
  description: BilingualText;
  kind: 'standard' | 'breakfast' | 'volunteer-lunch' | 'private-personal';
  organiserId: MemberId;
  isPublic: boolean;
  isCancelled: boolean;
  cancellationReason?: BilingualText;
  changeHistory: BilingualText[];
  movedFromTime?: string; // e.g. "10:00–12:00"
  // Single source of truth: an event can be linked into multiple calendars
  calendarLinks: CalendarLink[];
  // Family coordination (only visible to members of the linked family calendar)
  familyCoordination?: FamilyCoordination;
  // Volunteer roster (NEVER visible to visitor)
  volunteerMeta?: VolunteerMeta;
  // Private owner-only sensitivity marker (e.g. personal aid interest / appointment)
  privateOwnerOnly?: boolean;
  sensitiveTag?: BilingualText;
  bookingOutsideScope?: boolean;
  // Optional direct event-level invites for private events
  eventInvites?: CalendarInvite[];
  demoTag?: 'breakfast' | 'volunteer' | 'conflict';
}

export interface NotificationItem {
  id: string;
  recipientIds: Array<RoleId | MemberId>;
  category: 'urgent-change' | 'cancellation' | 'roster' | 'invite' | 'rsvp' | 'reminder';
  isUrgent: boolean;
  createdAt: string;
  eventId?: string;
  calendarId?: string;
  genericTitle: BilingualText;
  genericBody: BilingualText;
  detailTitle: BilingualText;
  detailBody: BilingualText;
  readBy: Record<string, boolean>;
  dedupeKey?: string;
}

export interface ReminderSettings {
  oneDayBefore: boolean;
  oneHourBefore: boolean;
  twentyMinBeforeDeparture: boolean;
  quietHoursEnabled: boolean;
  quietStart: string; // HH:MM
  quietEnd: string; // HH:MM
  genericPreviewsOnly: boolean;
}

export interface CalendarState {
  currentRole: RoleId;
  language: Language;
  rtlTest: boolean;
  activeView: CalendarViewMode;
  selectedDate: string; // YYYY-MM-DD
  weekStartDate: string; // Monday YYYY-MM-DD
  monthAnchor: string; // YYYY-MM-01
  selectedEventId: string | null;
  activeCalendarFilterIds: Record<string, boolean>;
  calendars: CalendarDefinition[];
  events: EventRecord[];
  notifications: NotificationItem[];
  reminderSettings: ReminderSettings;
  simulatedNowTime: string; // HH:MM for demonstrating quiet hours
  breakfastMoved: boolean;
  uiFeedback: {
    text: BilingualText;
    tone: 'info' | 'warning' | 'success';
  } | null;
}
