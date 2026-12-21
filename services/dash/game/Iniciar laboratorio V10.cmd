@echo off
setlocal DisableDelayedExpansion
title DLA Dash V10 - Laboratorio
set "DLA_MODE=--iniciar"
if /i "%~1"=="--detener" set "DLA_MODE=--detener"
if /i "%~1"=="--comprobar" set "DLA_MODE=--comprobar"
set "DLA_JS=%~dp0integracion\local.cjs"
set "DLA_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%DLA_NODE%" set "DLA_NODE=%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1210-742-0_26.1210.742.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if exist "%DLA_NODE%" (
  "%DLA_NODE%" "%DLA_JS%" %DLA_MODE%
) else (
  "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$n=Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue; if($n){$exe=$n.Source}else{$exe=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Where-Object PublisherId -eq '3k8sg7r9htsxt' | Sort-Object Version -Descending | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'} | Where-Object {Test-Path -LiteralPath $_ -PathType Leaf} | Select-Object -First 1}; if(!$exe){Write-Output 'No se encontro Node.js en el equipo.';exit 1}; & $exe $env:DLA_JS $env:DLA_MODE;exit $LASTEXITCODE"
)
if errorlevel 1 (
  if /i "%DLA_MODE%"=="--iniciar" pause
  exit /b 1
)
if /i "%DLA_MODE%"=="--iniciar" pause
exit /b 0


