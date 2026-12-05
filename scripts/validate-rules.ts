import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CityIdSchema, RulebookSchema } from "../shared/src/schemas.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RULES_DIR = path.resolve(__dirname, "../data/rules");

async function main(): Promise<void> {
  const entries = await readdir(RULES_DIR, { withFileTypes: true });
  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  if (jsonFiles.length === 0) {
    console.error(`No JSON rulebooks found in ${RULES_DIR}`);
    process.exit(1);
  }

  let hasError = false;

  for (const fileName of jsonFiles) {
    const cityId = fileName.replace(/\.json$/, "");
    const cityCheck = CityIdSchema.safeParse(cityId);
    if (!cityCheck.success) {
      console.error(`❌ ${fileName}: "${cityId}" is not a valid CityId.`);
      hasError = true;
      continue;
    }

    const filePath = path.join(RULES_DIR, fileName);
    let parsedJson: unknown;
    try {
      const raw = await readFile(filePath, "utf8");
      parsedJson = JSON.parse(raw);
    } catch (err) {
      console.error(`❌ ${fileName}: Failed to read/parse JSON:`, err);
      hasError = true;
      continue;
    }

    const result = RulebookSchema.safeParse(parsedJson);
    if (!result.success) {
      console.error(`❌ ${fileName}: Schema validation failed:`);
      for (const issue of result.error.issues) {
        console.error(`   - [${issue.path.join(".")}] ${issue.message}`);
      }
      hasError = true;
      continue;
    }

    const seenIds = new Set<string>();
    const duplicates: string[] = [];
    for (const rule of result.data) {
      if (seenIds.has(rule.id)) {
        duplicates.push(rule.id);
      }
      seenIds.add(rule.id);
    }

    if (duplicates.length > 0) {
      console.error(`❌ ${fileName}: Duplicate rule IDs found: ${duplicates.join(", ")}`);
      hasError = true;
      continue;
    }

    console.log(`✅ ${fileName}: Valid (${result.data.length} rules)`);
  }

  if (hasError) {
    process.exit(1);
  }

  console.log(`\nAll ${jsonFiles.length} rulebooks validated successfully.`);
}

main().catch((err) => {
  console.error("Unexpected error during rule validation:", err);
  process.exit(1);
});
