# Harmless process-launch regression. No manifests, configuration files, wallet files or keys.
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$nodePath = (Get-Command node -CommandType Application | Select-Object -First 1).Source
if ($nodePath -isnot [string] -or -not $nodePath) { throw 'Expected one Node application path' }
foreach ($scenario in @('node-version', 'failed-start')) {
  $start = [Diagnostics.ProcessStartInfo]::new()
  $start.FileName = $nodePath
  $start.WorkingDirectory = $repo
  $start.UseShellExecute = $false
  $start.CreateNoWindow = $true
  $start.RedirectStandardInput = $true
  $start.RedirectStandardOutput = $true
  $start.RedirectStandardError = $true
  # Same allowlist as start-wallet-rpc.ps1; never inherit application credentials or Node hooks.
  $start.Environment.Clear()
  foreach ($name in @('PATH', 'SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA')) {
    $value = [Environment]::GetEnvironmentVariable($name)
    if ($value) { $start.Environment[$name] = $value }
  }
  $start.ArgumentList.Add('--version')
  if ($scenario -eq 'failed-start') {
    $start.FileName = Join-Path $repo ('missing-node-' + [guid]::NewGuid().ToString('N') + '.exe')
    if (Test-Path -LiteralPath $start.FileName) { throw 'Expected a nonexistent synthetic executable' }
  }
  $child = [Diagnostics.Process]::new()
  $child.StartInfo = $start
  $childStarted = $false
  try {
    if ($scenario -eq 'failed-start') {
      $rejected = $false
      try { $childStarted = $child.Start() } catch { $rejected = $true }
      if (-not $rejected -or $childStarted) { throw 'Synthetic failed start was not rejected' }
    } else {
      $childStarted = $child.Start()
      if (-not $childStarted) { throw 'Could not start Node version check' }
      $child.StandardInput.Close()
      if (-not $child.WaitForExit(10000)) { throw 'Node version check timed out' }
      $version = $child.StandardOutput.ReadToEnd().Trim()
      if ($child.ExitCode -ne 0 -or $version -notmatch '^v22\.\d+\.\d+$' -or $child.StandardError.ReadToEnd()) {
        throw 'Node 22 process validation failed'
      }
    }
  } finally {
    if ($childStarted -and -not $child.HasExited) { $child.Kill($true) }
    $child.Dispose()
  }
}
[Console]::Out.WriteLine('Passed Node --version launch and failed-start cleanup with a cleared environment; no wallet configuration read.')
