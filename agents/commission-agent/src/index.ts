import "dotenv/config";
import { requireNumberEnv } from "@agent-portal/shared-utils";
import { createApp } from "./app.js";

const app = await createApp();
const port = requireNumberEnv("COMMISSION_AGENT_PORT");

await app.listen({ port, host: "0.0.0.0" });
