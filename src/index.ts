import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { dualBrainRouter } from "./routes/dual-brain.routes.js";
import { agentsRouter } from "./routes/agents.routes.js";
import previewRouter from "./routes/preview.routes.js";
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "AXONETIS HostFlow Server" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "healthy", service: "AXONETIS HostFlow Server", phase: "3", timestamp: new Date().toISOString() });
});

app.use("/api/agents", agentsRouter);
app.use("/api/preview", previewRouter);
app.use("/api/dual-brain", dualBrainRouter);

const PORT = 8090;

app.listen(PORT, () => {
  console.log(`AXONETIS Backend running on port ${PORT}`);
});
