
const fs = require("fs");
const path = require("path");
const https = require("https");
const { spawnSync } = require("child_process");
const tar = require("tar");

const ROOT = __dirname;
const VENDOR = path.join(ROOT, "vendor");
const SOURCE = path.join(VENDOR, "FossFLOW");
const ARCHIVE = path.join(VENDOR, "fossflow.tar.gz");

const REPOSITORY =
  "https://codeload.github.com/wisrovi/FossFLOW/tar.gz/refs/heads/master";

function download(url, destination, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 10) {
      return reject(new Error("Too many download redirects"));
    }

    https.get(url, (response) => {
      const status = response.statusCode;

      if ([301, 302, 303, 307, 308].includes(status)) {
        const location = response.headers.location;
        response.resume();

        if (!location) {
          return reject(new Error("Redirect location missing"));
        }

        return resolve(
          download(new URL(location, url).toString(), destination, redirects + 1)
        );
      }

      if (status !== 200) {
        response.resume();
        return reject(new Error(`Download failed: HTTP ${status}`));
      }

      const output = fs.createWriteStream(destination);

      response.pipe(output);

      output.on("finish", () => {
        output.close(resolve);
      });

      output.on("error", reject);
      response.on("error", reject);
    }).on("error", reject);
  });
}

function run(command, args, cwd) {
  console.log(`\n$ ${command} ${args.join(" ")}`);

  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: "3005",
      CI: "false"
    }
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`${command} failed with exit code ${result.status}`);
  }
}

async function main() {
  console.log("Preparing FossFLOW deployment...");

  fs.mkdirSync(VENDOR, { recursive: true });

  if (fs.existsSync(SOURCE)) {
    fs.rmSync(SOURCE, { recursive: true, force: true });
  }

  if (fs.existsSync(ARCHIVE)) {
    fs.unlinkSync(ARCHIVE);
  }

  console.log("Downloading FossFLOW source...");
  await download(REPOSITORY, ARCHIVE);

  console.log("Extracting FossFLOW source...");
  fs.mkdirSync(SOURCE, { recursive: true });

  await tar.x({
    file: ARCHIVE,
    cwd: SOURCE,
    strip: 1
  });

  if (!fs.existsSync(path.join(SOURCE, "package.json"))) {
    throw new Error("Invalid FossFLOW source: package.json not found");
  }

  console.log("Installing FossFLOW dependencies...");
  run("npm", ["install", "--no-audit", "--no-fund"], SOURCE);

  console.log("Building FossFLOW library...");
  run("npm", ["run", "build:lib"], SOURCE);

  console.log("Building FossFLOW application...");
  run("npm", ["run", "build:app"], SOURCE);

  const output = path.join(
    SOURCE,
    "packages",
    "fossflow-app",
    "build"
  );

  if (!fs.existsSync(path.join(output, "index.html"))) {
    throw new Error(`Build output missing index.html: ${output}`);
  }

  console.log("\nFossFLOW build completed successfully!");
  console.log(`Output directory: ${output}`);
  console.log("Application port: 3005");
}

main().catch((error) => {
  console.error("\nFossFLOW build failed:", error);
  process.exit(1);
});
