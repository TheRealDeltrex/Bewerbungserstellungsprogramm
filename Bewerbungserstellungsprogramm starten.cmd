@echo off
setlocal
title Bewerbungserstellungsprogramm

rem Startet das Bewerbungserstellungsprogramm per Doppelklick.
rem
rem Dieses Fenster IST der Server: es bleibt offen, solange die Anwendung
rem laeuft. Zum Beenden das Fenster schliessen oder Strg+C druecken.
rem
rem Bewusst ohne Umlaute und ohne Sonderzeichen geschrieben. Eine .cmd wird in
rem der Codepage der Konsole gelesen, nicht als UTF-8; Umlaute kommen dort je
rem nach Rechner als Buchstabensalat an oder zerlegen den Befehl.

rem Die Warteschleife ruft dieses Skript noch einmal mit --browser auf. Das
rem spart eine zweite Datei und vermeidet verschachtelte Anfuehrungszeichen,
rem an denen solche Startskripte regelmaessig scheitern.
if /i "%~1"=="--browser" goto browser

cd /d "%~dp0"

echo ==========================================
echo    Bewerbungserstellungsprogramm
echo ==========================================
echo.

rem --- Laeuft schon einer? -------------------------------------------------
rem Bei belegtem Port 3000 weicht Next auf 3001 aus. Dann liefen zwei Server
rem und man wuesste nicht, welchen der Browser zeigt. Also nur oeffnen.
netstat -an | findstr /r /c:":3000 .*LISTENING" >nul
if not errorlevel 1 (
  echo Es laeuft bereits ein Server auf Port 3000.
  echo Es wird kein zweiter gestartet, nur der Browser geoeffnet.
  start "" "http://localhost:3000"
  echo.
  rem Kurz stehen lassen, damit die Meldung lesbar ist. `ping` statt `timeout`:
  rem `timeout` bricht ab, sobald die Eingabe umgeleitet ist.
  ping -n 6 127.0.0.1 >nul
  exit /b 0
)

rem --- Ist Node da? --------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo FEHLER: Node.js wurde nicht gefunden.
  echo Bitte von https://nodejs.org installieren und neu versuchen.
  echo.
  pause
  exit /b 1
)

rem --- Fehlt etwas? --------------------------------------------------------
rem `npm ci` statt `npm install`: es baut node_modules genau nach
rem package-lock.json auf und zieht grundsaetzlich nichts Neueres nach. Die
rem Anwendung soll in der geprueften Fassung laufen, heute wie in zwei Jahren.
if not exist "node_modules" (
  echo Die Pakete fehlen. Der erste Start dauert deshalb ein paar Minuten.
  echo.
  call npm ci
  if errorlevel 1 goto fehler
  echo.
)

rem --- Ist Chromium da? ----------------------------------------------------
rem Playwright legt Chromium ausserhalb des Projekts ab
rem (%LOCALAPPDATA%\ms-playwright). Das kann verschwinden, ohne dass am
rem Projekt etwas fehlt -- und ohne Chromium gibt es kein PDF. Also bei jedem
rem Start nachsehen, nicht nur beim ersten.
rem
rem Geholt wird ueber die mitgelieferte Playwright-Fassung im Projekt, nicht
rem ueber `npx playwright`: `npx` wuerde sich die neueste Fassung aus dem Netz
rem ziehen und einen Chromium-Stand holen, der nicht zur eingebauten passt.
node -e "const{chromium}=require('playwright');process.exit(require('node:fs').existsSync(chromium.executablePath())?0:1)" 2>nul
if errorlevel 1 (
  echo Chromium fuer die PDF-Erzeugung fehlt und wird geholt ...
  call node "node_modules\playwright\cli.js" install chromium
  if errorlevel 1 goto fehler
  echo.
)

rem --- Zwischenstand wegraeumen --------------------------------------------
rem `.next` ist reiner Zwischenspeicher und wird beim Start neu aufgebaut.
rem Wird er alt oder halb beschrieben, kennt der Entwicklungsserver einzelne
rem Routen nicht mehr: der Export antwortete dann mit "404", obwohl am Code
rem nichts fehlte. Ein paar Sekunden Neuaufbau sind das allemal wert.
if exist ".next" rd /s /q ".next"

rem --- Browser oeffnen, sobald die Anwendung antwortet ---------------------
start "" /min "%~f0" --browser

echo Die Anwendung startet. Der Browser oeffnet sich von selbst,
echo sobald sie bereit ist.
echo.
echo Zum Beenden dieses Fenster schliessen.
echo.

call npm run dev
if errorlevel 1 goto fehler
exit /b 0

:fehler
echo.
echo Es ist ein Fehler aufgetreten. Die Meldung steht darueber.
echo.
pause
exit /b 1

rem -------------------------------------------------------------------------
rem Wartet, bis die Anwendung antwortet, und oeffnet dann den Browser.
rem Hoechstens 90 Sekunden - laenger braucht auch ein kalter Start nicht.
:browser
for /l %%i in (1,1,90) do (
  curl -s -o nul --max-time 2 "http://localhost:3000" && (
    start "" "http://localhost:3000"
    exit /b 0
  )
  ping -n 2 127.0.0.1 >nul
)
exit /b 0
