const fs = require("fs");
const { spawnSync } = require("child_process");
const path = require("path");

const androidProject = path.resolve(__dirname, "..", "android");
if (!fs.existsSync(androidProject)) {
  const result = spawnSync("npx", ["cap", "add", "android"], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
