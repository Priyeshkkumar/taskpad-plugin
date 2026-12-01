@echo off
rem Windows launcher for connector.js (the same job as the `taskpad-connector` sh script).
rem Order: %TASKPAD_NODE%, node on PATH, the usual install folders (Node.js installer,
rem nvm-windows, Volta, Scoop), then a Node.js inside the ChatGPT app if there is one.
setlocal

if defined TASKPAD_NODE if exist "%TASKPAD_NODE%" ( set "NODE=%TASKPAD_NODE%" & goto run )

for %%N in (node.exe) do if not "%%~$PATH:N"=="" ( set "NODE=%%~$PATH:N" & goto run )

for %%N in (
  "%ProgramFiles%\nodejs\node.exe"
  "%ProgramFiles(x86)%\nodejs\node.exe"
  "%LOCALAPPDATA%\Programs\nodejs\node.exe"
  "%NVM_SYMLINK%\node.exe"
  "%LOCALAPPDATA%\Volta\bin\node.exe"
  "%ProgramFiles%\Volta\node.exe"
  "%USERPROFILE%\scoop\apps\nodejs\current\node.exe"
  "%USERPROFILE%\scoop\apps\nodejs-lts\current\node.exe"
  "%LOCALAPPDATA%\Programs\ChatGPT\resources\cua_node\node.exe"
  "%LOCALAPPDATA%\Programs\ChatGPT\resources\cua_node\bin\node.exe"
) do if exist %%N ( set "NODE=%%~N" & goto run )

echo [taskpad-connector] Node.js 18 or newer was not found. Install it from https://nodejs.org, or set TASKPAD_NODE to the full path of node.exe. 1>&2
exit /b 127

:run
echo [taskpad-connector] using node at %NODE% 1>&2
if "%TASKPAD_REQUEST_MODE%"=="1" goto request
"%NODE%" "%~dp0connector.js" %*
exit /b %ERRORLEVEL%

:request
"%NODE%" "%~dp0taskpad-request.cjs"
exit /b %ERRORLEVEL%
