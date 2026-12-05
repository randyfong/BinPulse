import "dotenv/config";
import express from "express";
import cors from "cors";
import { preloadAllRulebooks } from "./engine/ruleEngine.js";
import { rulesRouter } from "./routes/rules.js";
import { classifyRouter } from "./routes/classify.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/rules", rulesRouter);
app.use("/api/classify", classifyRouter);

preloadAllRulebooks();

app.listen(port, () => {
  console.log(`BinPulse backend listening on http://localhost:${port}`);
});
