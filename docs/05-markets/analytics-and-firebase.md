# 지표 수집 및 Firebase 정책 (Zero-Firebase 기본)

## 1단계: 출시 후 90일 검증 (기본값 — Zero-Firebase)

- 앱에 Firebase SDK(Auth, Firestore, Analytics, Crashlytics)를 탑재하지 않는다.
- 기본 지표는 **Google Play Console**(설치 수, 검색/ASO 전환율, 삭제율, Android Vitals 크래시·ANR)과 **AdMob Console**(일 노출, 매치율, eCPM, 일 매출)으로 추적한다.
- `packages/product-core`의 `AnalyticsPort` 인터페이스만 호출 지점에 연결해 두고, 기본 구현은 `NoopAnalyticsPort`를 사용한다.

## 2단계: 상위 20% 성장 앱 확장 (선택적 Analytics-Lite)

일 오가닉 설치 10명 이상 또는 명확한 우상향 추세가 확인되어 내부 퍼널(온보딩·핵심 완료율·보상형 클릭률) 최적화가 필요해지면 아래 절차로 확장한다.

1. 공용 무료(Spark) Firebase 프로젝트(예: `seolee-ad-portfolio-1`, 프로젝트당 최대 30개 앱)에 Android 앱을 등록한다(Firestore/Auth는 사용하지 않음).
2. `google-services.json`은 레포에 커밋하지 않고 GitHub `google-play` Environment Secret `FIREBASE_ANDROID_GOOGLE_SERVICES_JSON_BASE64`로만 등록한다.
3. `@seorilabs/app-mobile-kit`의 `useAppBootstrap({ appSlug, analytics })` 옵션에 `@react-native-firebase/analytics` 기반 `AnalyticsPort` 구현체를 주입한다(`packages/product-core`와 UI 코드 변경 없음).
4. GA4 → BigQuery 일일 내보내기(무료 100만 이벤트/일 한도)와 `ga4-bigquery-analytics` 스킬로 `app_info.id`별 코호트·퍼널을 분석한다.
