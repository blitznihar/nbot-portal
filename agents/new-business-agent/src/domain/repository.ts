import { MongoClient } from "mongodb";
import type { SubmittedPolicy } from "@agent-portal/shared-types";
import { readSeedJson } from "@agent-portal/shared-utils";

export interface NewBusinessRepository {
  listPolicies(): Promise<SubmittedPolicy[]>;
  findPolicy(policyNumber: string): Promise<SubmittedPolicy | undefined>;
}

export function createNewBusinessRepository(): NewBusinessRepository {
  const mongoUrl = process.env.MONGO_URL;
  const seedDir = process.env.MONGO_SEED_DIR;
  let clientPromise: Promise<MongoClient> | undefined;

  async function mongoClient() {
    if (!mongoUrl) {
      throw new Error("MONGO_URL is not configured");
    }
    clientPromise ??= new MongoClient(mongoUrl).connect();
    return clientPromise;
  }

  async function seedPolicies() {
    if (!seedDir) {
      return [];
    }
    return readSeedJson<SubmittedPolicy[]>(seedDir, "submitted-policies.json");
  }

  return {
    async listPolicies() {
      try {
        const client = await mongoClient();
        const rows = await client
          .db()
          .collection("submitted_policies")
          .find({}, { projection: { _id: 0 } })
          .sort({ policyNumber: 1 })
          .toArray();
        return rows as unknown as SubmittedPolicy[];
      } catch {
        return seedPolicies();
      }
    },
    async findPolicy(policyNumber: string) {
      try {
        const client = await mongoClient();
        const row = await client
          .db()
          .collection("submitted_policies")
          .findOne({ policyNumber }, { projection: { _id: 0 } });
        return row ? (row as unknown as SubmittedPolicy) : undefined;
      } catch {
        const rows = await seedPolicies();
        return rows.find((policy) => policy.policyNumber === policyNumber);
      }
    }
  };
}
