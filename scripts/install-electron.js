/**
 * Ensures Electron binary is fully extracted (fixes incomplete npm postinstall on Windows).
 */
const { downloadArtifact } = require("@electron/get");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

const electronDir = path.join(__dirname, "..", "node_modules", "electron");
const distDir = path.join(electronDir, "dist");
const version = require(path.join(electronDir, "package.json")).version;
const marker = path.join(distDir, "icudtl.dat");

function isComplete() {
  return (
    fs.existsSync(path.join(electronDir, "path.txt")) &&
    fs.existsSync(path.join(distDir, "electron.exe")) &&
    fs.existsSync(marker)
  );
}

function killElectronProcesses() {
  if (process.platform !== "win32") return;
  try {
    execSync("taskkill /IM electron.exe /F", { stdio: "ignore" });
  } catch {
    /* not running */
  }
}

function extractZipWin(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const escapedZip = zipPath.replace(/'/g, "''");
  const escapedDest = destDir.replace(/'/g, "''");
  execSync(
    `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${escapedZip}' -DestinationPath '${escapedDest}' -Force"`,
    { stdio: "inherit" }
  );
}

async function main() {
  if (isComplete()) {
    console.log("Electron already installed.");
    return;
  }

  killElectronProcesses();

  console.log(`Installing Electron ${version}...`);
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 500 });
  }

  const zipPath = await downloadArtifact({
    version,
    artifactName: "electron",
    force: process.env.force_no_cache === "true",
    platform: process.platform === "win32" ? "win32" : process.platform,
    arch: process.arch,
  });

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "electron-extract-"));
  console.log("Extracting to temp folder:", tempDir);

  try {
    if (process.platform === "win32") {
      extractZipWin(zipPath, tempDir);
    } else {
      const extract = require("extract-zip");
      await extract(zipPath, { dir: tempDir });
    }

    fs.mkdirSync(path.dirname(distDir), { recursive: true });
    if (process.platform === "win32") {
      execSync(`robocopy "${tempDir}" "${distDir}" /E /NFL /NDL /NJH /NJS /NC /NS`, {
        stdio: "ignore",
      });
      fs.rmSync(tempDir, { recursive: true, force: true });
    } else {
      fs.renameSync(tempDir, distDir);
    }
  } catch (err) {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
    throw err;
  }

  fs.writeFileSync(path.join(electronDir, "path.txt"), "electron.exe");

  if (!isComplete()) {
    throw new Error(
      "Electron extract incomplete. Close any Electron apps, pause antivirus for this folder, then run: npm run electron:install"
    );
  }
  console.log("Electron ready.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
