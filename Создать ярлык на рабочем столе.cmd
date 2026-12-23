@echo off
setlocal
set "SDROOT=%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $root=$env:SDROOT; $game=Join-Path $root 'index.html'; if (!(Test-Path -LiteralPath $game)){throw 'Please extract the entire ZIP first.'}; $desk=[Environment]::GetFolderPath('DesktopDirectory'); $file=Join-Path $desk 'Space Defender.lnk'; $n=1; while(Test-Path -LiteralPath $file){$n++; $file=Join-Path $desk ('Space Defender ('+$n+').lnk')}; $shell=New-Object -ComObject WScript.Shell; $shortcut=$shell.CreateShortcut($file); $shortcut.TargetPath=$game; $shortcut.WorkingDirectory=$root; $shortcut.IconLocation=(Join-Path $root 'space.ico')+',0'; $shortcut.Description='Space Defender'; $shortcut.Save(); Write-Host ('Shortcut created: '+$file)"
pause
