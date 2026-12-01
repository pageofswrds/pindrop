# Pindrop

Pindrop opens on the Seattle area. Enable **Use device location** in Settings and the map centers on your device as soon as it gets a fix. A blue dot with a white ring and a soft pulse marks each broadcasting device. Tap a dot to see the account handle. Settings also shows your coordinates and lets you pause sharing. A dot expires about 20 seconds after the last update.

[Watch the three-device walkthrough](media/pindrop.mp4). The recording uses independent browser sessions, local test identities, and simulated GPS. The screenshot shows Tycho’s view after selecting Ariadne.

<img src="media/pindrop.png" width="300" alt="Three blue location dots over San Francisco, with Ariadne’s handle visible and Map and Settings tabs below">

## Run your own demo

Use Bun 1.4.2 or later and Node 22 or later. From the Pindrop checkout, point the launcher at a checkout of public Exact. The following commands use a sibling directory named exact-sdk.

```sh
git clone https://github.com/expo/exact ../exact-sdk
git -C ../exact-sdk checkout d0df313eaaa1fb89561c9627b33738f4f57ce7ec
(cd ../exact-sdk && bun install --frozen-lockfile)
export EXACT="$(cd ../exact-sdk && pwd)"
bun exact.mjs --help
bun install --frozen-lockfile
bun "$EXACT/scripts/exact.mjs" setup --check --platform web
```

Use Exact’s setup command if the check reports missing build tools. If you use rustup, place its Cargo executable first on PATH. In the project directory, start the in-memory Snapback backend:

```sh
bun run backend
```

In a second terminal, seed the room and start the app:

```sh
bunx --no-install snapback4 seed fixtures/room.json --port 4418
bun exact.mjs web --port 4328
```

Open http://127.0.0.1:4328 in separate browser profiles. In **Settings**, sign in locally as `tycho`, `kepler`, or `ariadne`, one per client. Select **Use device location** and allow location access. Each device appears once its operating system supplies a fix. For a browser rehearsal, set a different geolocation override in each browser’s developer tools. Change one override while the clients are open to see that dot move on the other maps.

With both local services running, `node scripts/check-room.mjs` runs the three-client walkthrough and checks GPS updates and expiry. Set `CHROME_PATH` to a compatible Chromium executable if Playwright’s default browser is unavailable. Use a fresh local backend seeded with the three fixtures, and close other sessions using those identities.

## Run on Jera with ATProto accounts

Pindrop owns its schema namespace, membership table, temporary position table and enrollment service identity. The app reads its display handle from the private membership record. Coordinates are shared only with enrolled members and are never posted to ATProto. Removing a member immediately hides their dot from peers and denies subsequent room access. Jera and Pindrop still share a Snapback process, store and DID-bound account sessions. A session issued through the shared gateway carries the account’s existing Jera permissions. A separate Snapback instance and session issuer would provide a stronger boundary.

The intended hosted roster is `tycho.jera.ink`, `kepler.jera.ink`, and `ariadne.jera.ink`. Resolve each handle to its current DID when enrolling it. The local fixtures use independent development principals.

Jera hosts the verified OAuth flow. Pindrop uses the signed-in account’s DID as its Snapback principal. The operator enrolls each participating DID with a display label, typically its handle. One DID represents one marker. Use a different account on each simulator. The app sends coordinates to the demo room and requests the basic ATProto sign-in scope.

1. Add **only** [pindrop.q](snapback/pindrop.q) under that filename to the shared server’s schema set. Keep Jera’s existing schema. The filename determines the operation namespace. Compile and stage the combined release using the server’s backup and release process. The standalone local persona schema and seed belong on the loopback demo only.
2. Add `dev.pindrop.demo:/oauth` to the gateway’s existing `JERA_AUTH_CALLBACKS`. Preserve existing callbacks. From the trusted server, enroll each agent with the `pindrop.pindropEnroll` mutation as `service:pindrop-admin`, passing its verified DID as `account` and its display handle as `label`. Use `pindrop.pindropRemove` with the same service and account DID to end access. The service credential stays on the server.
3. Build for the iOS Simulator on a Mac with Xcode 27.1+ and Exact’s iOS prerequisites. Use the Jera backend at build time:

   ```sh
   EXACT_BACKEND_ORIGIN=https://snapback.jera.ink bun exact.mjs ios
   ```

4. Install the resulting simulator app in each Expo session. In **Settings**, sign in with the corresponding ATProto account, select **Use device location**, and allow foreground location access. Return to **Map**. Set a different location per session. For example:

   ```sh
   eas simulator:control location.set 37.7955 -122.3937 --id "$TYCHO_SESSION"
   eas simulator:control location.set 37.8024 -122.4058 --id "$KEPLER_SESSION"
   ```

   Run the command again with new coordinates for the same session and watch its dot move on the other devices. Parallel hosted sessions require available account concurrency. [Expo session setup](https://docs.expo.dev/eas/simulators/how-to/start-a-session/) · [Expo location controls](https://docs.expo.dev/eas/simulators/how-to/control-with-eas-cli/)

## Verification

Two hosted Expo iPhones running Pindrop in Safari and a third client in a local browser shared one demo room. Changing one iPhone’s GPS with `eas simulator:control location.set` moved its dot on the other iPhone’s screen. The rehearsal used local demo identities. The native iOS build and real ATProto sign-in still need end-to-end verification.

The local walkthrough also passed with three isolated Chromium sessions. The Jera-configured web bundle compiled. In a disposable instance of the combined Jera backend, two enrolled test accounts shared a location, an outsider’s reads and writes were refused, and a member could not enroll another account.
