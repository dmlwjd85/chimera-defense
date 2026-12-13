# 키메라 디펜스 Android

| 항목 | 설정 |
| --- | --- |
| 앱 이름 | 키메라 디펜스 |
| Google Play 및 향후 결제 검증에 사용할 패키지명 | `com.jjaem.chimeradefense` |
| 버전 | 1.0.0 (1) |
| 형식 | Android App Bundle (.aab), 업로드 키 서명 전 |
| 지원 환경 | Android 8.0 이상, 최신 Android System WebView 권장 |
| 대상 SDK | 36 |

## 빌드

Linux에서 Node.js 22.12 이상, JDK 21, zip, unzip, Android SDK Platform 36과 Build Tools 36.0.0을 사용한다. [bundletool 1.18.2](https://github.com/google/bundletool/releases/tag/1.18.2)의 전체 JAR을 받는다. 아래 경로는 설치 위치에 맞게 지정한다.

```sh
export ANDROID_HOME=/path/to/android-sdk
export BUNDLETOOL_JAR=/path/to/bundletool-all-1.18.2.jar
npm ci
npm run android:aab
```

빌드가 끝나면 bundletool이 번들과 패키지명을 검사한다. 출력은 `android/out/com.jjaem.chimeradefense-unsigned.aab`다. 다음 출시에는 AndroidManifest.xml의 versionCode를 올린다.

## 출시 전에

- Google Play에 제출할 때 해당 앱의 업로드 키로 AAB에 서명한다. 키와 암호는 저장소나 배포 폴더에 넣지 않는다. AAB는 휴대폰에 직접 설치하는 형식이 아니다.
- Play 내부 테스트에서 가로 화면, 소리, 백그라운드 복귀, 이메일 로그인과 저장 복원을 확인한다. 웹 브라우저와 앱의 기기 저장 공간은 분리된다.
- 웹 게임은 앱 안에 포함된다. 웹 업데이트와 Google 로그인 팝업은 Android 빌드에서 숨긴다. 네이티브 Google 로그인과 Play Billing은 아직 연결하지 않았다.
- 영혼석과 신계 인장은 플레이로 얻는다. 실제 결제를 추가할 때 서버에서 패키지명, 상품과 구매 토큰을 검증하고 구매 복원 기록을 로컬 세이브와 분리한다.

## 모바일 리소스

Android 빌드는 기존 터치 화면용 그림 묶음을 사용한다. 배경과 캐릭터의 개별 원본, PC용 묶음, 작업용 리그 화면은 중복으로 담지 않는다. 동작 시트, 도감, 소리와 전투 효과는 별도 파일을 유지한다. 원본에 없는 13스테이지 엔딩 그림은 기존 스테이지 배경을 사용한다.
