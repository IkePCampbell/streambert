import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readEnvFile(file) {
  const values = {};
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return values;
  }
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const fileEnv = readEnvFile(path.join(root, ".env"));
const url = process.env.STREAMBERT_TV_URL || fileEnv.STREAMBERT_TV_URL || "";
const stick = process.env.STREAMBERT_STICK || fileEnv.STREAMBERT_STICK || "";

if (!/^https?:\/\/[^/\s]+/i.test(url)) {
  fail(
    "Set STREAMBERT_TV_URL in .env to http://YOUR_LAN_IP:5173/?tv=1",
  );
}
if (!/^[^:\s]+:\d+$/.test(stick)) {
  fail("Set STREAMBERT_STICK in .env to YOUR_STICK_IP:5555");
}

function adb(args) {
  const result = spawnSync("adb", args, { stdio: "inherit" });
  if (result.error) fail(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

adb(["connect", stick]);
adb(["-s", stick, "shell", "am", "force-stop", "com.streambert.tv"]);
adb([
  "-s",
  stick,
  "shell",
  "am",
  "start",
  "-n",
  "com.streambert.tv/.MainActivity",
  "--es",
  "start_url",
  url,
]);
console.log("Stick will open " + url);
