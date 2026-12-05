# TankDelta

TankDelta helps freshwater aquarium keepers compare a water change's expected nitrate level with the level they measure afterward.

For example, a tank holds 80 L at 40 mg/L. Replacing 20 L with water at 10 mg/L gives an estimated 32.5 mg/L. A follow-up reading of 35 mg/L is 2.5 mg/L above that estimate. TankDelta also compares ranges from test strips.

Aquarium profiles, drafts, and measurements stay in the app's local storage. The core calculation works offline. TankDelta uses Google AdMob for a banner on the history screen after the first saved comparison.

## Development

Use Node and pnpm as pinned in the repository.

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run check:release
pnpm run prepare:android
```

To run the web development environment with the local storage adapter:

```sh
pnpm --filter @seorilabs/mobile exec expo start --web
```

The Android app uses the shared Expo SQLite and UMP adapters. The web development runtime can exercise the record flow and storage failures. Android SDK and Play installation checks are tracked separately.

## Design and release

- [Approved design and test plan](docs/design/README.md)
- [Google Play metadata](play-store/google-play.config.json)
- [Release checklist](docs/06-release/release-checklist.md)
- [Privacy policy](https://www.seorilabs.com/en/privacy/)
