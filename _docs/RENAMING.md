# Renaming the template

Run this checklist top to bottom once, right after cloning the template for a new project.

Decide up front:

- **Display name** — what users see (e.g. `Acme`)
- **Bundle id** — reverse-DNS, lowercase (e.g. `com.acme.app`)
- **Package directory path** — the bundle id as a path (e.g. `com/acme/app`)

## 1. Frontend identity

- [ ] `frontend/capacitor.config.ts` — `appId`, `appName`
- [ ] `frontend/package.json` — `"name"`

## 2. Android

- [ ] `frontend/android/app/build.gradle` — `namespace` and `applicationId`
- [ ] Move the activity to the new package path and update its `package` line:

```bash
cd frontend/android/app/src/main/java && git mv com/example/helloworld com/acme/app
```

- [ ] `frontend/android/app/src/main/java/.../MainActivity.java` — `package com.acme.app;`
- [ ] `frontend/android/app/src/main/res/values/strings.xml` — all four strings
      (`app_name`, `title_activity_main`, `package_name`, `custom_url_scheme`)

## 3. iOS

- [ ] `frontend/ios/App/App.xcodeproj/project.pbxproj` — `PRODUCT_BUNDLE_IDENTIFIER`
      (two occurrences: Debug and Release)
- [ ] `frontend/ios/App/App/Info.plist` — `CFBundleDisplayName`

## 4. Backend

- [ ] `backend/composer.json` — `name`, `description`
- [ ] `backend/.env.example` **and** your `backend/.env` — `APP_NAME`
      (flows into outbound auth emails via `MAIL_FROM_NAME`)

## 5. Docs & meta

- [ ] `README.md`, `backend/README.md`, `frontend/README.md` — titles/references
- [ ] `LICENSE` — copyright holder
- [ ] `CLAUDE.md` — repository description
- [ ] `frontend/src/app.html` — the default `<title>`

## 6. Branding assets

- [ ] Replace the sources in `frontend/assets/` (keep the filenames):
      `icon-only.png` 1024×1024, `icon-foreground.png` / `icon-background.png` 1024×1024
      (adaptive icon: keep art inside the middle ~66% of the foreground),
      `splash.png` / `splash-dark.png` 2732×2732. `logo.svg` is the editable source.
- [ ] Regenerate and repackage:

```bash
cd frontend && npm run assets && npm run build && npx cap sync
```

## 7. Release setup (per project — never commit secrets)

- [ ] Android: create a keystore and add a `signingConfigs` release block —
      see [Android signing docs](https://developer.android.com/studio/publish/app-signing)
- [ ] iOS: set the Team and bundle id under Signing & Capabilities in Xcode

## 8. Verify nothing was missed

```bash
grep -ri --exclude-dir={node_modules,vendor,build,.svelte-kit,.git,.gradle} \
  -e helloworld -e "com\.example" -e "lsc stack" -e "lsc-stack" .
```

Only intentional hits (e.g. this file's examples, `_docs/decisions.md` history) should remain. Then:

```bash
cd frontend && npm run build && npx cap sync android
cd backend && ./vendor/bin/sail artisan test
```

---

If the project goes public with outside users, that's the moment to add community
health files (SECURITY.md, CONTRIBUTING.md, issue templates) — the template
deliberately ships without them.
