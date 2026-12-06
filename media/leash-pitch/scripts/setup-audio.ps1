$ErrorActionPreference = 'Stop'
python -m pip install --user -r "$PSScriptRoot/../requirements.txt"
if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed' }
$modelCache = Join-Path $env:USERPROFILE '.cache/kokoro'
New-Item -ItemType Directory -Force $modelCache | Out-Null
foreach ($file in @('kokoro-v1.0.onnx','voices-v1.0.bin')) {
  $target = Join-Path $modelCache $file
  if (-not (Test-Path -LiteralPath $target)) {
    curl.exe --fail --location --retry 3 "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/$file" --output $target
    if ($LASTEXITCODE -ne 0) { throw "Could not download $file" }
  }
}
