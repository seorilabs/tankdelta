# Seorilabs Starter Template — Ad-Supported App (Public)

무료·AdMob 광고형 글로벌 앱을 **Public 저장소 + 무료 GitHub-hosted CI + Zero-Firebase 기본 구성**으로 빠르게 만들고 배포하기 위한 React Native(Expo) 템플릿입니다.

## 설계 원칙

- **공개 저장소 + CI 비용 0원**: 모든 정적 게이트(`ubuntu-latest`), Android AAB 빌드(`ubuntu-latest`), 향후 iOS 빌드(`macos-26`)를 GitHub-hosted 무료 러너에서 실행합니다. self-hosted ARC 러너는 public PR에서 절대 사용하지 않습니다.
- **Zero-Firebase 기본 + 2단계 확장**: 백엔드(Auth·Firestore·Functions)와 분석 SDK를 기본 탑재하지 않고 **Google Play Console + AdMob Console**로 90일 검증을 진행합니다. 코드에는 `AnalyticsPort` 인터페이스와 `NoopAnalyticsPort`가 이미 연결되어 있으므로, 성장 신호가 확인된 상위 앱에만 공용 Firebase Analytics-Lite 어댑터를 30분 내로 교체 부착할 수 있습니다.
- **Google Play 계정 라우팅 (방안 A)**:
  - 일반 무료·광고 포트폴리오 앱(기본값): `Seolee Apps` (`wellknowngeek@gmail.com`, ID `5547060480954653351`)
  - 조직 계정 필수 카테고리(건강·돌봄 등) 또는 `Seori Labs` 공식 브랜드 주력 무료 앱: `Seori Labs` 조직 (`ih@seorilabs.com`, ID `5851687664284043768`)
  - Play Billing(인앱결제·구독·유료 배포)이 필요한 앱: `SeoriLabs` 주력 한국 개인 (`magicsih@gmail.com`, ID `7593567020638200144`)
- **공용 라이브러리 자동 반영 (`seorilabs/app-foundation` + Renovate)**: 스플래시 수명주기, 광고(AdMob·UMP·빈도캡), 지표 팩토리, SQLite 백업, 연례 Android `targetSdk` 플러그인은 공개 npm 패키지(`@seorilabs/app-core`, `@seorilabs/app-mobile-kit`, `@seorilabs/expo-release-plugin`)로 중앙 관리합니다. `.github/renovate.json`이 patch·minor 업데이트 PR을 자동 생성하고 무료 `ubuntu-latest` `Static Checks` 통과 시 `main`에 자동 머지하므로, 다음 릴리즈 빌드 때 전 앱에 일괄 반영됩니다.
- **스팸·복제 금지**: 공용 인프라(AdMob/UMP, SQLite 백업, 15개 언어 파이프라인, CI)만 공유하고, 앱별 도메인 로직·정보 구조(IA)·UI·아이콘·스토어 문구는 반드시 독립적으로 설계합니다.

## 디렉터리 구조

```text
apps/mobile/                 # Expo SDK 58 (CNG Prebuild) React Native 앱
  app.config.ts              # @seorilabs/expo-release-plugin(createSeoriExpoPlugins) 사용
  src/App.tsx                # 제품 고유 UI (@seorilabs/app-mobile-kit useAppBootstrap 연결)
  src/i18n/                  # 앱 전용 15개 언어 키 (공통 설정·개인정보 키는 app-mobile-kit 상속)
packages/product-core/       # 제품 고유 순수 도메인 로직 (@seorilabs/app-core 재사용)
play-store/                  # Google Play 설정 및 다국어 ASO 문구
app-store/                   # 90일 검증 통과 후 iOS 확장용 설정 자리
scripts/                     # 정적·아키텍처·다국어·public 위생·Expo prebuild·앱 초기화 스크립트
.github/                     # seorilabs/.github 재사용 워크플로우 caller + renovate.json
```

## 새 앱 시작 절차

1. GitHub에서 `Use this template`으로 **Public 저장소**를 생성합니다.
2. 의존성을 설치하고 앱 메타데이터를 초기화합니다.

```bash
pnpm install
pnpm run init:app -- --slug my-tool --name "My Niche Tool" --package com.seorilabs.mytool
```

3. `apps/mobile/assets/`의 아이콘·스플래시와 `apps/mobile/src/App.tsx`의 스타터 화면을 제품 고유 UI로 교체합니다.
4. 로컬 전체 게이트를 확인합니다.

```bash
pnpm run check
```

5. GitHub 저장소 설정:
   - `google-play` Environment에 `GOOGLE_PLAY_UPLOAD_KEYSTORE_BASE64`, `GOOGLE_PLAY_UPLOAD_KEYSTORE_PASSWORD`, `GOOGLE_PLAY_UPLOAD_KEY_PASSWORD` Secret 등록
   - Repository Variables에 `GOOGLE_WORKLOAD_IDENTITY_PROVIDER`, `GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL` 및 실운영 `EXPO_PUBLIC_ADMOB_ANDROID_*` 등록
   - `Initialize Release Version Ledger` 워크플로우를 저장소당 1회 실행 후 `Release Tag` → `Deploy Google Play`로 배포

## 로컬 검증 명령

```bash
pnpm run check            # core 단위 테스트 + typecheck + 아키텍처 경계 + 15개 언어 + public 위생 + 문서 점검
pnpm run prepare:android  # Expo CNG로 apps/mobile/android 생성 확인
pnpm run check:release    # 출시 전 미해결 placeholder(확정 필요 등) 점검
```
