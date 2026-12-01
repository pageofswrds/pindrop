# Pindrop

A small Exact + Snapback demo for showing multiple Expo Simulators on the same live map. The planned walkthrough starts two simulators, adds a third, then moves one device and watches its marker update on every screen.

## Current state

The Snapback backend supports one expiring position per device identity. The Exact client is still the generated starter. The map, the native location feed, and the hosted simulator walkthrough are pending.

## Run the backend locally

From the repo root with Bun installed:

```sh
bun install --frozen-lockfile
bun run check:backend
bun run backend
```

In a second terminal, publish two synthetic positions and read them from a third identity:

```sh
bunx --no-install snapback4 run reportPosition '{"latitudeE6":37774900,"longitudeE6":-122419400,"origin":"device"}' --as alice --port 4418
bunx --no-install snapback4 run reportPosition '{"latitudeE6":40712800,"longitudeE6":-74006000,"origin":"device"}' --as bob --port 4418
bunx --no-install snapback4 run activeDevices '{}' --as casey --port 4418
```

Coordinates are stored as integer millionths of a degree. Each publish replaces that identity’s last position. The backend removes positions after about 12 seconds without a report. The local server keeps data in memory. Its development personas are for loopback testing. Use a dedicated hosted deployment with guest sessions and synthetic coordinates for the shared demo. Signed-in participants in that deployment can read the current positions.

## Client and demo targets

- Use Exact’s native `@exact/geolocation` and `@exact/maps` packages. The working Exact revision is [`d0df313`](https://github.com/expo/exact/commit/d0df313eaaa1fb89561c9627b33738f4f57ce7ec). Its iOS build requires Xcode 27.1 or later and an Exact toolchain set up for `aarch64-apple-ios-sim`.
- Show one map with pinch zoom and one marker per position. **Move me** publishes a preset location. **Use device location** resumes the native feed.
- Package an iOS Simulator build, verify the same app on two concurrent Expo sessions, and record a device joining and moving. The shareable package should include this repo, the session setup steps, and a short recording of the working demo.
