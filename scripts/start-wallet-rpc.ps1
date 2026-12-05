param(
  [Parameter(Mandatory = $true)][string]$Manifest,
  [Parameter(Mandatory = $true)][string]$CaptureDirectory,
  [ValidateSet('capture', 'wait')][string]$Mode = 'capture',
  [ValidateRange(1024, 65535)][int]$Port = 8545,
  [switch]$EnableSigning
)
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$plainBytes = $null
$child = $null
$childStarted = $false
Push-Location $repo
try {
  if (($Mode -eq 'wait') -ne $EnableSigning.IsPresent) {
    throw 'Signing mode requires the explicit EnableSigning switch'
  }
  $manifestPath = (Resolve-Path -LiteralPath $Manifest).Path
  $capturePath = [IO.Path]::GetFullPath($CaptureDirectory)
  $nodePath = (Get-Command node -CommandType Application | Select-Object -First 1).Source
  # This preflight reads configuration but prints only a local reference and public role metadata.
  # It never opens the wallet file. No private values appear in command arguments or output.
  $preflight = @'
import {readFile} from 'node:fs/promises';
import {loadServiceEnvironment} from './scripts/environment.mjs';
import {validateWalletManifest} from './scripts/wallet-rpc.mjs';
const manifest=validateWalletManifest(JSON.parse(await readFile(process.argv[1],'utf8')));
const env=await loadServiceEnvironment('chain',process.cwd(),process.env);
process.stdout.write(JSON.stringify({bundlePath:env.LEASH_OPERATIONAL_WALLETS_FILE,roles:manifest.roles}));
'@
  $metadataText = & $nodePath --input-type=module -e $preflight $manifestPath
  if ($LASTEXITCODE -ne 0) { throw 'Wallet preflight failed' }
  $metadata = $metadataText | ConvertFrom-Json
  if ($Mode -eq 'capture') {
    # No DPAPI read or decryption occurs in the default mode.
    & $nodePath scripts/wallet-rpc.mjs --manifest $manifestPath --capture-dir $capturePath --mode capture --port $Port
    if ($LASTEXITCODE -ne 0) { throw 'Capture service failed' }
  } else {
    if (-not $metadata.bundlePath) { throw 'Operational bundle reference required' }
    $bundlePath = (Resolve-Path -LiteralPath $metadata.bundlePath).Path
    if ($bundlePath.StartsWith($repo + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
      throw 'Encrypted operational keys must remain outside the repository'
    }
    Add-Type -AssemblyName System.Security
    $envelope = [IO.File]::ReadAllText($bundlePath) | ConvertFrom-Json
    $cipherBytes = [Convert]::FromBase64String($envelope.privateBundleDpapi)
    $plainBytes = [Security.Cryptography.ProtectedData]::Unprotect(
      $cipherBytes, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    $bundle = [Text.Encoding]::UTF8.GetString($plainBytes) | ConvertFrom-Json
    $selectedKeys = @{}
    foreach ($role in $metadata.roles.PSObject.Properties) {
      $entry = $bundle.($role.Name)
      if (-not $entry -or $entry.address -ine $role.Value -or $entry.privateKey -notmatch '^0x[0-9a-fA-F]{64}$') {
        throw 'Operational role does not match the reviewed manifest'
      }
      $selectedKeys[$role.Name] = $entry.privateKey
    }
    $packet = @{ keys = $selectedKeys } | ConvertTo-Json -Compress
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $nodePath
    $start.WorkingDirectory = $repo
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.RedirectStandardInput = $true
    # No inherited app credentials or Node preload hooks enter the key-holding child.
    $start.Environment.Clear()
    foreach ($name in @('PATH', 'SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA')) {
      $value = [Environment]::GetEnvironmentVariable($name)
      if ($value) { $start.Environment[$name] = $value }
    }
    foreach ($argument in @('scripts/wallet-rpc.mjs', '--manifest', $manifestPath, '--capture-dir', $capturePath, '--mode', 'wait', '--port', [string]$Port)) {
      $start.ArgumentList.Add($argument)
    }
    $child = [Diagnostics.Process]::new()
    $child.StartInfo = $start
    $childStarted = $child.Start()
    if (-not $childStarted) { throw 'Could not start restricted signer' }
    $child.StandardInput.Write($packet)
    $child.StandardInput.Close()
    [Array]::Clear($plainBytes, 0, $plainBytes.Length)
    $plainBytes = $null
    $packet = $null
    $bundle = $null
    $selectedKeys = $null
    $entry = $null
    $child.WaitForExit()
    if ($child.ExitCode -ne 0) { throw 'Restricted signer failed' }
  }
} catch {
  [Console]::Error.WriteLine('Restricted wallet startup failed; review the manifest, local configuration and wallet access.')
  exit 1
} finally {
  if ($plainBytes) { [Array]::Clear($plainBytes, 0, $plainBytes.Length) }
  if ($child) {
    if ($childStarted -and -not $child.HasExited) { $child.Kill($true) }
    $child.Dispose()
  }
  Pop-Location
}
