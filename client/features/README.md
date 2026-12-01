# Historical browser features

These Cucumber/Selenium files predate the client migration. They are not run by
`npm test` or `npm run test:e2e`, and require an untracked BrowserStack configuration.

The local Playwright suite in `e2e/migration.spec.cjs` replaces the site-loading
monitor and representative registration validation cases. It also covers invalid
login/logout, authenticated navigation/history and actual deck selection/game startup,
network reconnection and leaving a game
against disposable local services. Its monitoring assertion uses the Doomtown
title, replacing the unrelated Game of Thrones title in the old feature.

The remaining registration examples and successful registration/email activation
scenario have not been ported or validated. Preserve them as reference for the
account/forms conversion batch, with activation/email tests isolated from live
services. Do not report these historical scenarios as passing migration checks.
