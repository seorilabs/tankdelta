# Agent Instructions

## 저장소 성격

- 이 저장소는 **Public 저장소**다. 서명 키스토어(`.jks`, `.keystore`), `key.properties`, `google-services.json`, `GoogleService-Info.plist`, 서비스 계정 JSON, 개인 키를 절대 커밋하지 않는다.
- 기본 배포 대상은 **Google Play(`wellknowngeek@gmail.com`, `Seolee Apps`, ID `5547060480954653351`)**이며, Play Billing(인앱결제·구독)을 넣지 않는다. 조직 필수 카테고리나 `Seori Labs` 공식 브랜드 주력 무료 앱은 `ih@seorilabs.com`(`5851687664284043768`), 유료·IAP 전환은 `magicsih@gmail.com`(`7593567020638200144`)으로 별도 승인·이전한다.
- AppsInToss는 대상이 아니다. iOS(App Store)는 Google Play 90일 검증을 통과한 상위 앱에만 선택 확장한다.

## 아키텍처 및 스팸 방지 가드레일

- `packages/product-core`는 순수 TypeScript로 유지한다. React Native, Expo, AdMob, Firebase 등 플랫폼 SDK를 import하지 않는다(`pnpm run check:architecture`).
- 기본 지표 정책은 **Zero-Firebase(`NoopAnalyticsPort`)**다. 서버 기능이 필요 없는 오프라인 앱에 Firebase Auth·Firestore를 임의로 추가하지 않는다.
- 광고는 반드시 `AdFrequencyGuard`와 UMP 동의(`UmpConsentAdapter`)를 거친다. 개발 빌드에서는 항상 Google 공식 테스트 광고 ID만 사용한다.
- 이 템플릿에서 만든 각 앱은 서로 다른 핵심 작업(Job), 데이터 모델, UI/IA, 아이콘, 스토어 문구를 가져야 한다. 스킨만 바꾼 복제·템플릿 양산은 금지한다.

## CI 및 검증

- public PR과 push 워크플로우는 항상 `ubuntu-latest`에서 실행한다(ARC 러너 금지, `secrets: inherit` 금지).
- 코드 변경 후 최소 아래 명령을 통과시킨다.

```bash
pnpm run check
```
