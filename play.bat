@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==================================================
echo   F1 Career ^& AI Overhaul (LibreCorsa) - Launcher
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado neste computador.
  echo Instale o Node.js 22 LTS em: https://nodejs.org/
  echo Depois feche esta janela e clique duas vezes em play.bat novamente.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERRO] npm nao encontrado. Reinstale o Node.js 22 LTS em: https://nodejs.org/
  echo Depois feche esta janela e tente novamente.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Instalando dependencias ^(primeira execucao^)...
  call npm install
  if errorlevel 1 (
    echo [ERRO] Falha ao executar npm install.
    pause
    exit /b 1
  )
)

if not exist "public\tracks\rwanda_official_short" (
  echo [2/3] Baixando pistas e carros de desenvolvimento...
  call npm run fetch-dev-content
  if errorlevel 1 (
    echo [AVISO] Nao foi possivel baixar todos os assets agora. Continuando...
  )
)

if not exist ".next" (
  if not exist "out\f1-career.html" (
    echo [3/3] Gerando build de producao ^(pode levar alguns minutos na primeira vez^)...
    call npm run build
    if errorlevel 1 (
      echo [ERRO] Falha ao executar npm run build.
      pause
      exit /b 1
    )
  )
)

echo.
echo Iniciando servidor em http://localhost:3000/f1-career ...
echo Deixe esta janela aberta enquanto joga. Pressione Ctrl+C para encerrar.
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000/f1-career"
call npm run start
pause
