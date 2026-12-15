import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:peace_lily/api.dart';
import 'package:peace_lily/contact_screen.dart';
import 'package:peace_lily/state.dart';

void main() {
  Future<List<Map<String, dynamic>>> pumpContact(WidgetTester tester) async {
    final sent = <Map<String, dynamic>>[];
    final client = MockClient((http.Request request) async {
      sent.add(jsonDecode(request.body) as Map<String, dynamic>);
      return http.Response(
        jsonEncode({'received': true}),
        201,
        headers: {'content-type': 'application/json'},
      );
    });
    final state = AppState(ShopApi(client: client));
    await tester.pumpWidget(MaterialApp(home: ContactScreen(state: state)));
    return sent;
  }

  Future<void> fill(WidgetTester tester, String label, String text) async {
    await tester.enterText(find.widgetWithText(TextFormField, label), text);
  }

  testWidgets('a message needs one way to answer, not always an email', (
    tester,
  ) async {
    final sent = await pumpContact(tester);
    await fill(tester, 'Your name', 'Dara');
    await fill(tester, 'How can we help?', 'Do you deliver?');
    await tester.tap(find.text('Send message'));
    await tester.pumpAndSettle();
    expect(
      find.textContaining('Add a phone number, Telegram or email'),
      findsOneWidget,
    );
    expect(sent, isEmpty);
  });

  testWidgets('a Telegram name alone is enough, and there is no subject', (
    tester,
  ) async {
    final sent = await pumpContact(tester);
    await fill(tester, 'Your name', 'Dara');
    await fill(tester, 'Telegram name', '@dara_k');
    await fill(tester, 'How can we help?', 'Do you deliver?');
    await tester.tap(find.text('Send message'));
    await tester.pumpAndSettle();
    expect(sent.single['telegram'], '@dara_k');
    expect(sent.single['email'], '');
    expect(sent.single.containsKey('subject'), isFalse);
    expect(find.textContaining('will answer on Telegram'), findsOneWidget);
  });
}
