import { cpSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const releaseDir = path.join(rootDir, 'release');
const stagingDir = path.join(releaseDir, '.itch-staging');
const zipPath = path.join(releaseDir, 'may-lang-itch.zip');

if (!existsSync(path.join(distDir, 'index.html'))) {
  console.error('Missing dist/index.html. Run `npm run build` first.');
  process.exit(1);
}

mkdirSync(releaseDir, { recursive: true });
rmSync(stagingDir, { recursive: true, force: true });
rmSync(zipPath, { force: true });

// Copy dist contents except Cloudflare-specific _headers
cpSync(distDir, stagingDir, {
  recursive: true,
  filter: (src) => path.basename(src) !== '_headers',
});

// Zip the contents of stagingDir with POSIX forward slashes so index.html and assets/*
// extract cleanly on Linux (itch.io) as well as Windows.
if (process.platform === 'win32') {
  const escapedRoot = stagingDir.replace(/'/g, "''");
  const escapedDest = zipPath.replace(/'/g, "''");
  const psScript = [
    'Add-Type -AssemblyName System.IO.Compression',
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `$root = (Resolve-Path '${escapedRoot}').Path`,
    `$zip = [System.IO.Compression.ZipFile]::Open('${escapedDest}', [System.IO.Compression.ZipArchiveMode]::Create)`,
    'try {',
    '  Get-ChildItem -Path $root -Recurse -File | ForEach-Object {',
    '    $rel = $_.FullName.Substring($root.Length).TrimStart("\\", "/") -replace "\\\\", "/"',
    '    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null',
    '  }',
    '} finally {',
    '  $zip.Dispose()',
    '}',
  ].join('; ');
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-r', zipPath, '.'], { cwd: stagingDir, stdio: 'inherit' });
}

rmSync(stagingDir, { recursive: true, force: true });

const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
console.log(`Created itch.io package: ${zipPath} (${sizeKb} KB)`);
