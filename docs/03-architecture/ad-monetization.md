# 광고 수익화 및 무효 트래픽(IVT) 방어 설계

## 포맷과 빈도 가드 (`AdFrequencyGuard`)

- **하단 적응형 배너 (`AnchoredBanner`)**: 주요 버튼과 구분선·여백을 확보해 오클릭을 방지한다.
- **전면 광고 (`Interstitial`)**: 첫 세션 면제, 핵심 작업 최소 2회 완료 후 노출, 노출 간 최소 120초 쿨다운, 보상형 광고 완료 직후 180초 유예.
- **보상형 동영상 (`Rewarded`)**: PDF/리포트 내보내기, 고급 프리셋, 추가 슬롯, 논리 힌트 등 선택형 가치 교환에만 배치한다.
- **앱 오프닝 (`App Open`)**: 첫 세션 면제, 백그라운드 복귀 시에만 호출, UTC 일 최대 2회, 최소 30분 쿨다운.

## UMP 동의 및 미디에이션

- 유럽(EEA/UK)과 미국 규제 주 트래픽을 위해 앱 시작 시 `AdsConsent.requestInfoUpdate()`와 `loadAndShowConsentFormIfRequired()`를 실행한다.
- `isPrivacyOptionsRequired === true`인 사용자에게 설정 화면의 "Ad privacy choices" 버튼을 항상 노출한다.
- 초기 트래픽이 붙기 시작하면 AdMob Console에서 Open Bidding 미디에이션(AppLovin·Meta·Unity 등)을 활성화해 eCPM을 끌어올린다.

## 무효 트래픽(IVT) 방지

- `__DEV__` 빌드 또는 환경변수 미설정 시 `@seorilabs/app-mobile-kit`의 `resolveAdUnitIds()`와 `@seorilabs/expo-release-plugin`의 `createSeoriExpoPlugins()`가 자동으로 Google 공식 테스트 광고 ID만 반환한다.
- 실운영 광고 ID는 레포에 커밋하지 않고 GitHub Repository Variables를 통해 릴리즈 빌드 시점에만 주입한다.
