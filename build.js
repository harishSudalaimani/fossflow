
const fs = require("fs");
const path = require("path");
const https = require("https");
const { spawnSync } = require("child_process");
const tar = require("tar");

const ROOT = __dirname;
const SOURCE = path.join(ROOT, "vendor", "FossFLOW");
const ARCHIVE = path.join(ROOT, "vendor", "fossflow.tar.gz");

function download(url, destination) {
  return new Promise((resolve, reject) => {
    https.get(url, response => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        if (!response.headers.location) {
          return reject(new Error("Redirect has no location"));
        }
        response.resume();
        return resolve(download(response.headers.location, destination));
      }

      if (response.statusCode !== 200) {
        response.resume();
        return reject(new Error(`Download failed: HTTP ${response.statusCode}`));
      }

      const output = fs.createWriteStream(destination);
      response.pipe(output);
      output.on("finish", () => output.close(resolve));
      output.on("error", reject);
    }).on("error", reject);
  });
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: process.env
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} failed with exit code ${result.status}`);
  }
}

async function main() {
  fs.mkdirSync(path.dirname(ARCHIVE), { recursive: true });

  console.log("Downloading FossFLOW source...");
  await download(
    "https://codeload.github.com/stan-smith/FossFLOW/tar.gz/refs/heads/main",
    ARCHIVE
  );

  fs.mkdirSync(SOURCE, { recursive: true });

  console.log("Extracting source...");
  await tar.x({
    file: ARCHIVE,
    cwd: SOURCE,
    strip: 1
  });

  console.log("Installing FossFLOW dependencies...");
  run("npm", ["install", "--no-audit", "--no-fund"], SOURCE);

  console.log("Building FossFLOW...");
  run("npm", ["run", "build"], SOURCE);

  console.log("FossFLOW build completed.");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
