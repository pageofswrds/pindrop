# Pindrop

Pindrop puts active demo devices on one zoomable map. Open another device and its marker appears. **Move me** cycles through three San Francisco landmarks. **Use device location** follows the operating system’s location feed, including GPS changes made by Expo Simulators. A marker expires about 20 seconds after the device stops reporting.

[Watch the three-device walkthrough](media/pindrop.mp4). This accelerated recording uses three independent browser sessions, synthetic identities and simulated GPS. The map below shows the view from Alice’s session.

<img src="media/pindrop.png" width="300" alt="Alice, Bob and Casey active at distinct points in San Francisco">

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

Open http://127.0.0.1:4328 in separate browser profiles or isolated contexts. Choose Alice, Bob and Casey on different clients. Each starts at a different landmark. Click **Move me** in one window and watch its labeled pin on another. To test GPS on a browser, set a synthetic location in its developer tools first. The room shares the coordinates it receives with enrolled participants.

With both local services running, `node scripts/check-room.mjs` runs the three-client walkthrough and checks GPS updates and expiry. Set `CHROME_PATH` to a compatible Chromium executable if Playwright’s default browser is unavailable. Use a fresh local backend seeded with the three fixtures, and close other sessions using those identities.

## Run on Jera with ATProto accounts

Jera hosts the verified OAuth flow. Pindrop uses the signed-in account’s DID as its Snapback principal. The operator enrolls each participating DID with a display label, typically its handle. One DID represents one marker. Use a different account on each simulator. The app sends coordinates to the demo room and requests the basic ATProto sign-in scope.

1. Add **only** [pindrop.q](snapback/pindrop.q) under that filename to the shared server’s schema set. Keep Jera’s existing schema. The filename determines the operation namespace. Compile and stage the combined release using the server’s backup and release process. The standalone local persona schema and seed belong on the loopback demo only.
2. Add `dev.pindrop.demo:/oauth` to the gateway’s existing `JERA_AUTH_CALLBACKS`. Preserve existing callbacks. From the trusted server, enroll each agent with the `pindrop.pindropEnroll` mutation as the service principal, passing its verified DID as `account` and its display handle as `label`. The service credential stays on the server.
3. Build for the iOS Simulator on a Mac with Xcode 27.1+ and Exact’s iOS prerequisites. Use the Jera backend at build time:

   ```sh
   EXACT_BACKEND_ORIGIN=https://snapback.jera.ink bun exact.mjs ios
   ```

4. Install the resulting simulator app in each Expo session. Sign in with the corresponding ATProto account and allow foreground location access. Set a different location per session. For example:

   ```sh
   eas simulator:control location.set 37.7955 -122.3937 --id "$ALICE_SESSION"
   eas simulator:control location.set 37.8024 -122.4058 --id "$BOB_SESSION"
   ```

   If an instance has been moved with **Move me**, select **Use device location** to resume GPS. Watch its marker from the other instance while changing that session’s coordinates. Parallel hosted sessions require available account concurrency. [Expo session setup](https://docs.expo.dev/eas/simulators/how-to/start-a-session/) · [Expo location controls](https://docs.expo.dev/eas/simulators/how-to/control-with-eas-cli/)

## Verification

The local demo was exercised on a real Snapback store with three isolated Chromium sessions. The Jera-configured web bundle compiled. In a disposable instance of the combined Jera backend, two enrolled test accounts shared a location, an outsider’s reads and writes were refused, and a member could not enroll another account. The iOS simulator build, real ATProto login from Pindrop, and the live Expo session walkthrough still need verification before a customer presentation.
