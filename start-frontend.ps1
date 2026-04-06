$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
npm --prefix (Join-Path $projectRoot 'frontend') run dev -- --host 0.0.0.0
