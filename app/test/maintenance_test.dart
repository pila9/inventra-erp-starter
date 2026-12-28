import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:peace_lily/api.dart';
import 'package:peace_lily/main.dart';
import 'package:peace_lily/state.dart';

void main() {
  testWidgets('maintenance mode shows the message until the shop reopens', (
    tester,
  ) async {
    // No saved sign-in on this pretend phone.
    TestWidgetsFlutterBinding.ensureInitialized().defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('plugins.it_nomads.com/flutter_secure_storage'),
          (_) async => null,
        );
    String? message = 'Back at 3 pm.';
    final client = MockClient(
      (_) async => http.Response(
        jsonEncode({
          'maintenance': message,
          'products': <Object>[],
          'business': {'name': 'Peace LiLy'},
        }),
        200,
      ),
    );

    await tester.pumpWidget(ShopApp(state: AppState(ShopApi(client: client))));
    await tester.pumpAndSettle();
    expect(find.text('Back at 3 pm.'), findsOneWidget);
    expect(find.text('Privacy policy'), findsOneWidget);
    expect(find.text('Bag'), findsNothing);

    message = null;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('Bag'), findsOneWidget);
  });
}
