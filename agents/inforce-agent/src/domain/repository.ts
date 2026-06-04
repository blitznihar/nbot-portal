import { MongoClient } from "mongodb";
import type { InforcePolicy } from "@agent-portal/shared-types";
import { readSeedJson } from "@agent-portal/shared-utils";

export interface InforceRepository {
  listPolicies(): Promise<InforcePolicy[]>;
  findPolicy(policyNumber: string): Promise<InforcePolicy | undefined>;
}

export function createInforceRepository(): InforceRepository {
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
    return readSeedJson<InforcePolicy[]>(seedDir, "inforce-policies.json");
  }

  return {
    async listPolicies() {
      try {
        const client = await mongoClient();
        const rows = await client
          .db()
          .collection("inforce_policies")
          .find({}, { projection: { _id: 0 } })
          .sort({ policyNumber: 1 })
          .toArray();
        return rows as unknown as InforcePolicy[];
      } catch {
        return seedPolicies();
      }
    },
    async findPolicy(policyNumber: string) {
      try {
        const client = await mongoClient();
        const row = await client
          .db()
          .collection("inforce_policies")
          .findOne({ policyNumber }, { projection: { _id: 0 } });
        return row ? (row as unknown as InforcePolicy) : undefined;
      } catch {
        const rows = await seedPolicies();
        return rows.find((policy) => policy.policyNumber === policyNumber);
      }
    }
  };
}
