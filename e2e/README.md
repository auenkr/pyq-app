## Expo Go Maestro Flows

These flows target Expo Go instead of the standalone `com.pyq.app` build.

Requirements:

- Android device visible in `adb devices`
- Expo Go installed on the device
- Expo dev server running on the same network
- `EXPO_URL` passed to Maestro, for example:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export PATH="/opt/homebrew/opt/openjdk@17/bin:$PATH:$HOME/.maestro/bin"
maestro test -e EXPO_URL="exp://192.168.1.10:8081" e2e/client-signin.yaml
```

The shared setup flow is `_open-expo-app.yaml`, which foregrounds Expo Go and opens the project using `openLink`.
