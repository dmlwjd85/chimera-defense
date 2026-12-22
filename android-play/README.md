# 키메라 디펜스 Android

| 항목 | 설정 |
| --- | --- |
| 앱 이름 | 키메라 디펜스 |
| Google Play 및 결제에 사용할 패키지명 | `com.jjaem.chimeradefense` |
| 버전 | 1.0.3 (5) |
| 형식 | Android App Bundle (.aab), 업로드 키 서명 전 |
| 지원 환경 | Android 8.0 이상, 최신 Android System WebView 권장 |
| 대상 SDK | 36 |

## 빌드

Linux에서 Node.js 22.12 이상, JDK 21, Gradle 8.13, Android SDK Platform 36과 Build Tools 36.0.0을 사용한다. [bundletool 1.18.2](https://github.com/google/bundletool/releases/tag/1.18.2)의 전체 JAR을 받는다. 아래 경로는 설치 위치에 맞게 지정한다.

```sh
export ANDROID_HOME=/path/to/android-sdk
export BUNDLETOOL_JAR=/path/to/bundletool-all-1.18.2.jar
npm ci
bash android-play/build.sh
```

빌드가 끝나면 bundletool이 번들과 패키지명을 검사한다. 출력은 `android-play/out/com.jjaem.chimeradefense-unsigned.aab`다. 다음 출시에는 android-play/build.gradle의 versionCode를 올린다.

## 출시 전에

- Google Play에 제출할 때 해당 앱의 업로드 키로 AAB에 서명한다. 키와 암호는 저장소나 배포 폴더에 넣지 않는다. AAB는 휴대폰에 직접 설치하는 형식이 아니다.
- Play 내부 테스트에서 가로 화면, 소리, 백그라운드 복귀, 이메일 로그인과 저장 복원을 확인한다. 웹 브라우저와 앱의 기기 저장 공간은 분리된다.
- 웹 게임은 앱 안에 포함된다. 웹 업데이트와 구글 로그인 팝업은 Android 빌드에서 숨긴다.

## Google Play 결제

- Play Billing 8.3.0의 일회성 비소모성 상품 `chimera.boss.themes.v1` 하나로 첫 화면과 승리 화면에 적용되는 테마 세 장을 제공한다. 상품 목록은 `android-play/play-products.json`에 있다. 권장 가격은 참고용이며 앱의 실제 표시는 Play가 반환한 통화와 가격을 사용한다.
- Play Console에서 영구 구매 옵션 하나를 활성화한다. 대여와 기간 한정 프로모션은 사용하지 않는다. 내부 테스트로 설치한 뒤 통합 상점의 보스 테마에서 구매, 취소, 대기, 구매 복원, 환불 후 재접속을 확인한다. 무료 성장과 전투 수치는 그대로 유지한다.
- AndroidX WebKit으로 앱 로컬 출처의 최상위 페이지에서만 결제를 요청할 수 있다. 상품 ID와 결제 대상은 Android가 결정한다. 웹에는 구매 토큰을 전달하지 않는다. 구매 대기 중에는 테마를 주지 않는다.
- 앱 복귀와 복원 요청 시 Play에서 해당 패키지와 상품의 구매 완료 상태를 조회한다. 구매 권한은 게임 저장 데이터와 분리해 앱 전용 캐시에 보관하고 미확인 구매는 승인한다. 정상 응답에서 구매가 사라지면 권한을 해제한다. 연결 오류 때는 마지막 확인 상태를 유지한다.
- 현재 구매 확인은 기기에서 처리한다. 별도 서버의 구매 토큰 검증이나 실시간 개발자 알림은 구성하지 않았다. 재화나 소모성 상품을 추가하기 전에는 서버에서 구매 토큰을 검증하고 중복 지급을 방지해야 한다.

## 모바일 리소스

Android 빌드는 기존 터치 화면용 그림 묶음을 사용한다. 배경과 캐릭터의 개별 원본, PC용 묶음, 작업용 리그 화면은 중복으로 담지 않는다. 동작 시트, 도감, 소리와 전투 효과는 별도 파일을 유지한다. 원본에 없는 13스테이지 엔딩 그림은 기존 스테이지 배경을 사용한다.

이 릴리스는 기존 Play 설치본의 저장 출처와 결제를 유지하는 전용 프로젝트로 빌드한다. 기본 Capacitor 프로젝트의 앱 ID는 다르므로 이 패키지의 업데이트용으로 사용할 수 없다.
