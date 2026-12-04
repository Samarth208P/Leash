$ErrorActionPreference = 'Stop'
$privateDir = Join-Path $env:USERPROFILE '.leash\services\leash'
$migrationEnv = Join-Path $privateDir 'supabase-migrate.env'
if (!(Test-Path -LiteralPath $migrationEnv)) {
  throw 'Private migration environment not found. Follow docs/supabase-setup.md first.'
}
$newPassword = Read-Host 'Enter the new Supabase postgres administrator password (hidden)' -AsSecureString
if ($newPassword.Length -eq 0) { throw 'Password cannot be empty' }
try {
  $env:LEASH_NEW_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $newPassword).Password
  @'
const fs = require('node:fs');
const path = require('node:path');
try {
const file = path.join(process.env.USERPROFILE, '.leash/services/leash/supabase-migrate.env');
const input = fs.readFileSync(file, 'utf8');
const match = input.match(/^DATABASE_URL=(.+)$/m);
if (!match) throw new Error('DATABASE_URL missing from migration environment');
const url = new URL(match[1].trim());
if (url.hostname !== 'aws-0-ap-south-1.pooler.supabase.com' || url.username !== 'postgres.shnmpodizdrwtgayfeds') {
  throw new Error('Migration environment does not target the expected Leash administrator');
}
url.password = encodeURIComponent(process.env.LEASH_NEW_ADMIN_PASSWORD);
delete process.env.LEASH_NEW_ADMIN_PASSWORD;
const temporary = `${file}.tmp`;
fs.writeFileSync(temporary, input.replace(/^DATABASE_URL=.+$/m, () => `DATABASE_URL=${url.href}`), { mode: 0o600 });
fs.renameSync(temporary, file);
} catch {
  // Node URL/parser errors can contain their input. Never print credential-bearing errors.
  process.stderr.write('Could not update the private migration environment; verify its path and format.\n');
  process.exitCode = 1;
}
'@ | node
  if ($LASTEXITCODE -ne 0) { throw 'Local administrator credential update failed' }
  ConvertFrom-SecureString $newPassword | Set-Content -LiteralPath (Join-Path $privateDir 'supabase-admin-password.dpapi')
  Write-Output 'Updated protected local migration credentials. Runtime configuration was preserved.'
} finally {
  Remove-Item Env:\LEASH_NEW_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  $newPassword = $null
}
