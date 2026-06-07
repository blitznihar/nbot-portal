const dbName = "agent_portal";
const target = db.getSiblingDB(dbName);
const fs = require("fs");

function readSeed(fileName) {
  return JSON.parse(fs.readFileSync(`/docker-entrypoint-initdb.d/${fileName}`, "utf8"));
}

target.customers.deleteMany({});
target.submitted_policies.deleteMany({});
target.inforce_policies.deleteMany({});

target.customers.insertMany(readSeed("customers.json"));
target.submitted_policies.insertMany(readSeed("submitted-policies.json"));
target.inforce_policies.insertMany(readSeed("inforce-policies.json"));

target.submitted_policies.createIndex({ policyNumber: 1 }, { unique: true });
target.inforce_policies.createIndex({ policyNumber: 1 }, { unique: true });
