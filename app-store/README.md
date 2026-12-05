# App Store (iOS) 확장 안내

이 템플릿의 기본 출시 대상은 **Google Play(`wellknowngeek@gmail.com`, `Seolee Apps`)**입니다.

Google Play 출시 후 **90일 선별 기준(일 오가닉 설치 10명 이상 또는 우상향 수익 신호)**을 통과한 앱만 iOS(App Store) 확장을 승인받아 진행합니다.

확장 시 필요한 파일:
1. `app-store/app-store.config.json` (`apple-app-store-registration` 스킬 스키마 준수)
2. `app-store/exportOptions.plist` (`exportOptions.plist.example` 참고)
3. GitHub `app-store` Environment에 Apple 배포 인증서·프로파일·ASC API 키 등록(public 저장소는 무료 GitHub-hosted `macos-26` 러너로 빌드)
