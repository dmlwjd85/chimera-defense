# 키메라 디펜스 앱 서명 (노트북에서 실행). 비밀번호는 이 창에만 입력하며 어디에도 저장하지 않는다.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Set-Location -LiteralPath $PSScriptRoot
$key = 'com.jjaem.chimeradefense-upload-v2.p12'
$ssl = @("$env:ProgramFiles\Git\mingw64\bin\openssl.exe", "$env:ProgramFiles\Git\usr\bin\openssl.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $ssl) { Write-Host 'Git에 들어 있는 openssl을 찾지 못했습니다. 이 화면을 클로드에게 알려 주세요.' -ForegroundColor Yellow; exit 1 }
# 키는 있던 자리에서 바로 읽는다(복사하지 않음)
$dir = @($PSScriptRoot, (Split-Path $PSScriptRoot), 'G:\내 드라이브\앱 출시 파일\Play 업로드 키 (v2)\chimera-defense') | Where-Object { [IO.File]::Exists([IO.Path]::Combine($_, $key)) } | Select-Object -First 1
if (-not $dir) { Write-Host "키 파일이 없습니다. 드라이브 [앱 출시 파일 > Play 업로드 키 (v2) > chimera-defense] 에서 $key 를 다운로드 폴더에 받은 뒤 다시 실행해 주세요." -ForegroundColor Yellow; exit 1 }
$out = Join-Path $PSScriptRoot 'UPLOAD.RSA'
Write-Host '키 비밀번호를 입력하고 Enter를 누르세요. (글자는 화면에 보이지 않습니다. 붙여넣기는 마우스 오른쪽 단추)' -ForegroundColor Cyan
if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out }
# 한글 폴더 이름이 openssl에 깨져 들어가지 않게, 키 폴더로 옮겨 가서 파일 이름만 준다
Set-Location -LiteralPath $dir
& $ssl cms -sign -binary -noattr -md sha256 -in (Join-Path $PSScriptRoot 'UPLOAD.SF') -signer (Join-Path $PSScriptRoot 'upload_certificate_v2.pem') -inkey $key -outform DER -out $out
if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $out) -and (Get-Item -LiteralPath $out).Length -gt 500) { Write-Host '서명 완료. 창을 닫고 클로드에게 "서명했어"라고 알려 주세요.' -ForegroundColor Green }
else { Write-Host '서명하지 못했습니다. 비밀번호를 확인하고 다시 실행해 주세요.' -ForegroundColor Yellow; & $ssl version; exit 1 }
