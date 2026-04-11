# magicplan Integration Field App Example

Minimal example app that shows a an app-to-app customer app integration workflow with magicplan.

## What it does

- opens magicplan to create or reopen a linked project
- receives a single `.magicplan` package back from the iOS share sheet
- matches the package to a job by `external_reference_id`, with `projectId` as a fallback
- replaces the previous import and surfaces project, form, space, and media data

## Handoff contract

Outbound from Field App:

```text
magicplanstd://project/{projectId}
magicplanstd://create-project?name={jobTitle}&external_reference_id={jobId}&address_1={street}&city={city}&zip={postalCode}&country={country}&latitude={latitude}&longitude={longitude}
```

Inbound from magicplan:

```text
application/vnd.magicplan.project-package+zip
```

The shared `.magicplan` archive contains `manifest.json` plus the referenced media files.

## Demo flow

1. Open `JB-24018 Alder Street Duplex`.
2. Tap `Create and open in magicplan`.
3. In magicplan, capture the plan and documentation.
4. Use `Share to Customer App` and choose `Field App`.
5. Return to the job and review the imported data.

`JB-24027 Maple Crest Residence` already includes a sample import for a faster walkthrough.

## Run locally

```bash
npm install
bundle install
npm run ios:pods
npm start
npm run ios
```

## Notes

- iOS only
- `Initial site assessment with magicplan` stays visible but disabled in the demo

## Verification

```bash
npx tsc --noEmit
npm test -- --runInBand
xcodebuild -workspace ios/CustomerFieldApp.xcworkspace -scheme CustomerFieldApp -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```
