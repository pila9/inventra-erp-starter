# Peace LiLy customer app

Flutter app for iPhone and Android. Same shop, same orders as the website.

How it works, how to run it and what is missing: see section 15 of `docs/DEVELOPER-GUIDE.md`.

```bash
flutter pub get
flutter run --dart-define=API_URL=http://localhost:3002   # local server; without it the app uses the LIVE shop
flutter test && flutter analyze
```
