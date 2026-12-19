import { SUMMIT_CONFIG } from '../data/summitConfig';
import { computeChamberGeometry } from '../lib/chamberLayout';
import type {
  ChamberCapacitySnapshot,
  ChamberSeatTemplate,
  DelegationRegistrationDraft,
  IRegistrationService,
  MockSubmissionReceipt,
  TableAllocationSnapshot,
  TableAvailabilityStatus,
} from './registrationService';

/**
 * Deterministic sample occupancy for realistic chamber spatial preview only.
 * Represents simulated mock states—never permanent database reservations.
 */
const SIMULATED_RESERVED_TABLE_NUMBERS = new Set([2, 5, 11, 18, 27]);
const SIMULATED_HOLD_TABLE_NUMBERS = new Set([8, 22]);

function buildTableSeats(lokSabhaCount: number, rajyaSabhaCount: number): ChamberSeatTemplate[] {
  const seats: ChamberSeatTemplate[] = [];
  for (let i = 1; i <= lokSabhaCount; i++) {
    seats.push({
      seatNumber: seats.length + 1,
      seatCode: `LS-0${i}`,
      house: 'LOK_SABHA',
      houseLabel: 'Lok Sabha',
    });
  }
  for (let j = 1; j <= rajyaSabhaCount; j++) {
    seats.push({
      seatNumber: seats.length + 1,
      seatCode: `RS-0${j}`,
      house: 'RAJYA_SABHA',
      houseLabel: 'Rajya Sabha',
    });
  }
  return seats;
}

export class MockRegistrationService implements IRegistrationService {
  // In-memory-only preview registry (cleared on browser refresh by design)
  private previewSubmissions = new Map<string, MockSubmissionReceipt>();

  async getCapacitySnapshot(overrideTables?: number): Promise<ChamberCapacitySnapshot> {
    const tables = overrideTables ?? SUMMIT_CONFIG.parliament.totalTables;
    const teamSize = SUMMIT_CONFIG.parliament.teamSize;
    const lokSabhaPerTeam = SUMMIT_CONFIG.parliament.lokSabhaPerTeam;
    const rajyaSabhaPerTeam = SUMMIT_CONFIG.parliament.rajyaSabhaPerTeam;

    return {
      configuredTables: tables,
      teamSize,
      lokSabhaPerTeam,
      rajyaSabhaPerTeam,
      totalSeats: tables * teamSize,
      maxLokSabhaSeats: tables * lokSabhaPerTeam,
      maxRajyaSabhaSeats: tables * rajyaSabhaPerTeam,
      isSimulatedData: true,
    };
  }

  async listTables(overrideTables?: number): Promise<TableAllocationSnapshot[]> {
    const tablesCount = overrideTables ?? SUMMIT_CONFIG.parliament.totalTables;
    const geometry = computeChamberGeometry(tablesCount);
    const { lokSabhaPerTeam, rajyaSabhaPerTeam } = SUMMIT_CONFIG.parliament;

    return geometry.nodes.map((node) => {
      let status: TableAvailabilityStatus = 'open';
      let simulatedPartyLabel: string | undefined;

      if (this.previewSubmissions.has(node.tableCode)) {
        status = 'simulated-hold';
        simulatedPartyLabel =
          this.previewSubmissions.get(node.tableCode)?.draftSnapshot.teamValues.teamName ||
          'In-Memory Preview Delegation';
      } else if (SIMULATED_RESERVED_TABLE_NUMBERS.has(node.tableNumber)) {
        status = 'simulated-reserved';
        simulatedPartyLabel = 'Simulated Demo Allocation';
      } else if (SIMULATED_HOLD_TABLE_NUMBERS.has(node.tableNumber)) {
        status = 'simulated-hold';
        simulatedPartyLabel = 'Simulated Provisional Hold';
      }

      return {
        tableNumber: node.tableNumber,
        tableCode: node.tableCode,
        label: node.label,
        ringNumber: node.ringNumber,
        wing: node.wing,
        status,
        seats: buildTableSeats(lokSabhaPerTeam, rajyaSabhaPerTeam),
        simulatedPartyLabel,
      };
    });
  }

  async submitRegistrationPreview(
    draft: DelegationRegistrationDraft,
  ): Promise<MockSubmissionReceipt> {
    const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const receipt: MockSubmissionReceipt = {
      ok: true,
      isSimulatedPreview: true,
      referenceCode: `YDS27-SIM-${randomSuffix}`,
      tableCode: draft.tableCode,
      submittedAtIso: new Date().toISOString(),
      statusLabel: 'Simulated Frontend Preview (Not Stored in Database)',
      disclosureMessage:
        'Frontend simulation completed in temporary in-memory state only. No database entry was created and this table is NOT permanently reserved until connected to the backend registration API.',
      draftSnapshot: draft,
    };

    this.previewSubmissions.set(draft.tableCode, receipt);
    return receipt;
  }
}

export const registrationService: IRegistrationService = new MockRegistrationService();
