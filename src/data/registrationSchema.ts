export type ConfigurableFieldType = 'text' | 'textarea' | 'email' | 'tel' | 'select';

export interface ConfigurableFormField {
  id: string;
  label: string;
  type: ConfigurableFieldType;
  placeholder: string;
  helperText?: string;
  required: boolean;
  options?: string[];
  colSpan?: 1 | 2;
}

/**
 * Declarative Frontend Registration Field Schema.
 * Per project architecture decisions, these fields remain completely configurable
 * and non-final until backend application specifications are supplied independently.
 */
export const REGISTRATION_FORM_SCHEMA = {
  schemaNotice:
    'Team and delegate inputs below represent a configurable prototype schema. Final application fields, validations, and backend contracts will be supplied separately.',

  teamFields: [
    {
      id: 'teamName',
      label: 'Delegation / Team Name',
      type: 'text',
      placeholder: 'e.g., Deccan Parliamentary Collective',
      helperText: 'Configurable group identifier for table allocation.',
      required: true,
      colSpan: 1,
    },
    {
      id: 'proposedPartyName',
      label: 'Proposed Party / Bloc Name',
      type: 'text',
      placeholder: 'Pending party assignment or delegation proposal',
      helperText: 'Optional until official 2027 party slate is released.',
      required: false,
      colSpan: 1,
    },
    {
      id: 'ideology',
      label: 'Legislative Orientation / Ideology',
      type: 'text',
      placeholder: 'e.g., Federalist, Reformist, Social Equity',
      required: false,
      colSpan: 1,
    },
    {
      id: 'teamLeaderName',
      label: 'Primary Delegation Lead Name',
      type: 'text',
      placeholder: 'Lead point of contact for table coordination',
      required: true,
      colSpan: 1,
    },
    {
      id: 'agendaSummary',
      label: 'Policy Priorities / Legislative Agenda Brief',
      type: 'textarea',
      placeholder: 'Optional statement outlining key priorities across both Houses...',
      required: false,
      colSpan: 2,
    },
  ] satisfies ConfigurableFormField[],

  memberFields: [
    {
      id: 'fullName',
      label: 'Full Name',
      type: 'text',
      placeholder: 'Delegate full name',
      required: true,
      colSpan: 2,
    },
    {
      id: 'college',
      label: 'Institution / College',
      type: 'text',
      placeholder: 'e.g., MJCET or participating university',
      required: true,
      colSpan: 2,
    },
    {
      id: 'email',
      label: 'Contact Email',
      type: 'email',
      placeholder: 'delegate@institution.edu',
      required: false,
      colSpan: 1,
    },
    {
      id: 'phone',
      label: 'Phone Number',
      type: 'tel',
      placeholder: '+91 XXXXX XXXXX',
      required: false,
      colSpan: 1,
    },
    {
      id: 'academicYear',
      label: 'Academic Year',
      type: 'select',
      placeholder: 'Select year',
      options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate / Other'],
      required: false,
      colSpan: 1,
    },
    {
      id: 'branch',
      label: 'Branch / Department',
      type: 'text',
      placeholder: 'e.g., CSE, ECE, Civil, Humanities',
      required: false,
      colSpan: 1,
    },
  ] satisfies ConfigurableFormField[],

  // Interactive scale presets demonstrating dynamic non-hardcoded ring expansion
  capacityScalePresets: [
    { tables: 40, label: '40 Tables (Initial Estimate · 200 Seats)' },
    { tables: 60, label: '60 Tables (Expanded · 300 Seats)' },
    { tables: 80, label: '80 Tables (Full Assembly · 400 Seats)' },
  ],
};
