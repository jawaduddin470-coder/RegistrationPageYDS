export type ChamberHouse = 'LOK_SABHA' | 'RAJYA_SABHA';
export type WingSide = 'west' | 'east';
export type TableAvailabilityStatus =
  | 'open'
  | 'simulated-reserved'
  | 'simulated-hold';

export interface ChamberSeatTemplate {
  seatNumber: number;
  seatCode: string;
  house: ChamberHouse;
  houseLabel: string;
}

export interface TableAllocationSnapshot {
  tableNumber: number;
  tableCode: string;
  label: string;
  ringNumber: number;
  wing: WingSide;
  status: TableAvailabilityStatus;
  seats: ChamberSeatTemplate[];
  simulatedPartyLabel?: string;
}

export interface ChamberCapacitySnapshot {
  configuredTables: number;
  teamSize: number;
  lokSabhaPerTeam: number;
  rajyaSabhaPerTeam: number;
  totalSeats: number;
  maxLokSabhaSeats: number;
  maxRajyaSabhaSeats: number;
  isSimulatedData: boolean;
}

export interface MemberDraftEntry {
  seatNumber: number;
  seatCode: string;
  house: ChamberHouse;
  values: Record<string, string>;
}

export interface DelegationRegistrationDraft {
  tableCode: string;
  teamValues: Record<string, string>;
  members: MemberDraftEntry[];
}

export interface MockSubmissionReceipt {
  ok: boolean;
  isSimulatedPreview: true;
  referenceCode: string;
  tableCode: string;
  submittedAtIso: string;
  statusLabel: string;
  disclosureMessage: string;
  draftSnapshot: DelegationRegistrationDraft;
}

/**
 * Backend-agnostic Registration Service interface.
 * UI components depend solely on this contract so a future API implementation
 * can replace the in-memory mock service without touching React components.
 */
export interface IRegistrationService {
  getCapacitySnapshot(overrideTables?: number): Promise<ChamberCapacitySnapshot>;
  listTables(overrideTables?: number): Promise<TableAllocationSnapshot[]>;
  submitRegistrationPreview(
    draft: DelegationRegistrationDraft,
  ): Promise<MockSubmissionReceipt>;
}
