import { readSeedJson } from "@agent-portal/shared-utils";
import type { CommissionRecord } from "@agent-portal/shared-types";
import mysql from "mysql2/promise";

interface CommissionRow {
  commission_id: string;
  policy_number: string;
  agent_id: string;
  status: CommissionRecord["status"];
  amount: string | number;
  currency: "USD";
  expected_payment_date: Date | string | null;
  paid_date: Date | string | null;
  hold_reason: string | null;
  source_system: "MySQL";
}

export interface CommissionRepository {
  listCommissions(agentId?: string): Promise<CommissionRecord[]>;
  findByPolicy(policyNumber: string, agentId?: string): Promise<CommissionRecord | undefined>;
}

function dateToString(value: Date | string | null): string | undefined {
  if (!value) {
    return undefined;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return value.slice(0, 10);
}

function mapRow(row: CommissionRow): CommissionRecord {
  return {
    commissionId: row.commission_id,
    policyNumber: row.policy_number,
    agentId: row.agent_id,
    status: row.status,
    amount: Number(row.amount),
    currency: row.currency,
    expectedPaymentDate: dateToString(row.expected_payment_date),
    paidDate: dateToString(row.paid_date),
    holdReason: row.hold_reason ?? undefined,
    sourceSystem: row.source_system
  };
}

export function createCommissionRepository(): CommissionRepository {
  const seedDir = process.env.MYSQL_SEED_DIR;
  let poolPromise: Promise<mysql.Pool> | undefined;

  async function pool() {
    const host = process.env.MYSQL_HOST;
    const port = Number.parseInt(process.env.MYSQL_PORT_INTERNAL ?? "", 10);
    const database = process.env.MYSQL_DATABASE;
    const user = process.env.MYSQL_USER;
    const password = process.env.MYSQL_PASSWORD;

    if (!host || Number.isNaN(port) || !database || !user || !password) {
      throw new Error("MySQL environment is not configured");
    }

    poolPromise ??= Promise.resolve(
      mysql.createPool({
        host,
        port,
        database,
        user,
        password,
        waitForConnections: true,
        connectionLimit: 4
      })
    );

    return poolPromise;
  }

  async function seedCommissions() {
    if (!seedDir) {
      return [];
    }
    return readSeedJson<CommissionRecord[]>(seedDir, "commissions.json");
  }

  return {
    async listCommissions(agentId?: string) {
      try {
        const connection = await pool();
        const [rows] = await connection.query<mysql.RowDataPacket[]>(
          agentId ? "SELECT * FROM commission_records WHERE agent_id = ? ORDER BY policy_number" : "SELECT * FROM commission_records ORDER BY policy_number",
          agentId ? [agentId] : []
        );
        return (rows as CommissionRow[]).map(mapRow);
      } catch {
        const rows = await seedCommissions();
        return agentId ? rows.filter((row) => row.agentId === agentId) : rows;
      }
    },
    async findByPolicy(policyNumber: string, agentId?: string) {
      try {
        const connection = await pool();
        const [rows] = await connection.query<mysql.RowDataPacket[]>(
          agentId
            ? "SELECT * FROM commission_records WHERE policy_number = ? AND agent_id = ? LIMIT 1"
            : "SELECT * FROM commission_records WHERE policy_number = ? LIMIT 1",
          agentId ? [policyNumber, agentId] : [policyNumber]
        );
        const row = (rows as CommissionRow[])[0];
        return row ? mapRow(row) : undefined;
      } catch {
        const rows = await seedCommissions();
        return rows.find((row) => row.policyNumber === policyNumber && (!agentId || row.agentId === agentId));
      }
    }
  };
}
