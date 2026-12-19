export type ConfirmationStatus = 'confirmed' | 'provisional' | 'pending';

export interface DataStatusMeta {
  status: ConfirmationStatus;
  label: string;
  note?: string;
}

/**
 * Central configuration for Youth Democratic Summit 2027.
 * Strictly separates confirmed 2027 structural parameters from pending/provisional fields.
 */
export const SUMMIT_CONFIG = {
  edition: 'YDS 2027',
  title: 'Youth Democratic Summit 2027',
  shortTitle: 'YDS 2027',
  organiserUnit: 'National Service Scheme (NSS), Unit No. 7598 — MJCET',
  institution: 'Muffakham Jah College of Engineering & Technology (MJCET)',
  parentSociety: 'Sultan-ul-Uloom Education Society (SUES)',
  affiliations: 'Affiliated to Osmania University · Approved by AICTE · Autonomous Institution',

  // Confirmed 2027 Event Dates
  dates: {
    status: 'confirmed' as ConfirmationStatus,
    display: '28, 29 and 30 January 2027',
    shortDisplay: '28–30 Jan 2027',
    days: [
      { dayNumber: 1, date: '28 January 2027', weekday: 'Thursday' },
      { dayNumber: 2, date: '29 January 2027', weekday: 'Friday' },
      { dayNumber: 3, date: '30 January 2027', weekday: 'Saturday' },
    ],
  },

  // Confirmed 2027 Chamber Seat Composition & Expandable Capacity Defaults
  parliament: {
    status: 'confirmed' as ConfirmationStatus,
    totalTables: 40, // Initial planning baseline; dynamically expandable in UI & service layer
    isHardCapacityLimit: false,
    chairsPerTable: 5,
    totalSeats: 40 * 5, // 200 initial seats at 40-table baseline
    teamSize: 5,
    lokSabhaPerTeam: 3,
    rajyaSabhaPerTeam: 2,
    maxLokSabhaSeats: 40 * 3, // 120 Lok Sabha MPs at 40-table baseline
    maxRajyaSabhaSeats: 40 * 2, // 80 Rajya Sabha MPs at 40-table baseline
    configurableNote:
      '40 tables is an initial planning baseline, not a fixed limit. Both the concentric chamber layout and backend service abstraction support dynamic capacity expansion while preserving the 3 Lok Sabha + 2 Rajya Sabha delegation ratio.',
  },

  // Scope & Technical Compliance Flags
  features: {
    includeGallerySection: false,
    registrationMode: 'ephemeral-in-memory-preview' as const,
    allowPersistentStorage: false,
    registrationDisclosure:
      'Interactive registration features run in temporary in-memory browser state only. Completing any form on this prototype does not submit an actual registration.',
  },

  // Configurable Destination for Official Registration CTA
  registrationCta: {
    label: 'Registration Preview',
    route: '/register',
    externalUrl: null as string | null,
    status: 'pending' as ConfirmationStatus,
    deadlineDisplay: 'To be announced by Organising Committee',
    feeDisplay: 'Pending 2027 confirmation',
  },
} as const;
