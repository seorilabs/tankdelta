# Google Play 출시 원장

- 소유 개발자 계정: `Seolee Apps` (`wellknowngeek@gmail.com`, ID `5547060480954653351`)
- 패키지명: `확정 필요`
- 수익화: 무료 배포, Play Billing 없음, AdMob 광고 있음(`ads: true`)
- 개인정보처리방침 URL: `https://www.seorilabs.com/privacy/` (앱 전용 정책이 필요하면 `/apps/<slug>/privacy/` 배포 후 HTTP 200 확인)
- 연락처 이메일: `cs@seorilabs.com`
- 데이터 안전(Data Safety): 계정 수집 없음, 온디바이스 로컬 저장 + 전체 삭제 경로 제공, Google Mobile Ads SDK의 기기·광고 ID·진단 정보 수집/공유 신고
- 자동 업로드: `.github/workflows/deploy-google-play.yml` (`ubuntu-latest` + WIF keyless + `scripts/prepare-native.mjs`)
