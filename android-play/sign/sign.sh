#!/usr/bin/env bash
# 업로드 키를 옮기지 않고 서명한다. 키와 비밀번호는 선생님 컴퓨터에서만 쓴다.
#   sign.sh prepare <서명 전.aab> <폴더>     → 노트북으로 보낼 폴더(UPLOAD.SF, 인증서, 실행 파일)를 만든다
#   sign.sh finish  <서명 전.aab> <폴더> <서명된.aab>  → 노트북에서 만든 UPLOAD.RSA를 끼우고 검사한다
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; cmd="$1"; aab="$(realpath "$2")"; dir="$3"
fp() { grep -oE '([0-9A-F]{2}:){31}[0-9A-F]{2}' | head -1; }
if [[ "$cmd" == prepare ]]; then
  # 파일 목록과 해시(MANIFEST.MF, UPLOAD.SF)는 어떤 키로 만들어도 같다. 한 번 쓰고 버리는 키로 만든다.
  mkdir -p "$dir"; tmp="$(mktemp -d)"; pw="$(openssl rand -hex 12)"
  keytool -genkeypair -storetype PKCS12 -keystore "$tmp/k.p12" -storepass "$pw" -alias upload -keyalg RSA -keysize 2048 -dname CN=throwaway >/dev/null 2>&1
  jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$tmp/k.p12" -storepass "$pw" -signedjar "$dir/base.aab" "$aab" upload >/dev/null
  mkdir -p "$dir/laptop"; unzip -p "$dir/base.aab" META-INF/UPLOAD.SF > "$dir/laptop/UPLOAD.SF"
  cp "$here/upload_certificate_v2.pem" "$here/sign.ps1" "$here/SIGN.bat" "$dir/laptop/"; rm -r "$tmp"; ls -l "$dir/laptop"
else
  out="$(realpath -m "$4")"; want="$(openssl x509 -in "$here/upload_certificate_v2.pem" -noout -fingerprint -sha256 | fp)"
  openssl cms -verify -binary -inform DER -in "$dir/laptop/UPLOAD.RSA" -content "$dir/laptop/UPLOAD.SF" -noverify -certfile "$here/upload_certificate_v2.pem" -out /dev/null
  cp "$dir/base.aab" "$out"; mkdir -p "$dir/put/META-INF"; cp "$dir/laptop/UPLOAD.RSA" "$dir/put/META-INF/"; (cd "$dir/put" && zip -q "$out" META-INF/UPLOAD.RSA)
  jarsigner -verify "$out" | grep -q 'jar verified'; got="$(keytool -printcert -jarfile "$out" | fp)"
  [[ "$got" == "$want" ]] || { echo "인증서 지문이 다릅니다: $got"; exit 1; }
  echo "서명 확인: $got"; ls -l "$out"
fi
