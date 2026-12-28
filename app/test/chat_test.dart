import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:peace_lily/api.dart';
import 'package:peace_lily/chat_screen.dart';
import 'package:peace_lily/state.dart';

void main() {
  /// A fake shop: "delivery" is answered, "problem" is answered with a hand-off, anything else is not known.
  Future<({List<Map<String, dynamic>> chats, List<Map<String, dynamic>> notes})>
  pumpChat(WidgetTester tester) async {
    final chats = <Map<String, dynamic>>[];
    final notes = <Map<String, dynamic>>[];
    final client = MockClient((http.Request request) async {
      final body = jsonDecode(request.body) as Map<String, dynamic>;
      Map<String, dynamic> json;
      if (request.url.path.endsWith('/shop/chat')) {
        chats.add(body);
        final message = (body['message'] as String).toLowerCase();
        json = message.contains('sale')
            ? {
                'reply': 'Here are our current offers.',
                'offers': [
                  {'title': 'Discount: Heels', 'path': 'shop/Shoes'},
                ],
              }
            : message.contains('popular')
            ? {
                'reply': 'Try our Rose Tea.',
                'handoff': false,
                'products': [
                  {'id': 7, 'name': 'Rose Tea', 'price': 4.5},
                ],
              }
            : message.contains('delivery')
            ? {'reply': 'We call you to arrange delivery.', 'handoff': false}
            : message.contains('problem')
            ? {'reply': 'I am sorry about that.', 'handoff': true}
            : {'reply': null, 'handoff': true};
      } else {
        notes.add(body);
        json = {'received': true};
      }
      return http.Response(
        jsonEncode(json),
        200,
        headers: {'content-type': 'application/json'},
      );
    });
    final state = AppState(ShopApi(client: client));
    await tester.pumpWidget(MaterialApp(home: ChatScreen(state: state)));
    return (chats: chats, notes: notes);
  }

  Future<void> ask(WidgetTester tester, String text) async {
    await tester.enterText(find.byType(TextField).last, text);
    await tester.tap(find.byIcon(Icons.send));
    await tester.pumpAndSettle();
  }

  testWidgets('a quick button asks its question and shows the answer', (
    tester,
  ) async {
    final fake = await pumpChat(tester);
    expect(find.textContaining('Hello, welcome! How can we help you'), findsOneWidget);
    await tester.tap(find.text('Delivery'));
    await tester.pumpAndSettle();
    expect(find.text('How long is delivery?'), findsOneWidget);
    expect(find.text('We call you to arrange delivery.'), findsOneWidget);
    expect(fake.chats.single['history'], isEmpty);
    expect(find.text('Ask the team'), findsNothing, reason: 'no hand-off yet');
    expect(find.text('Delivery'), findsNothing, reason: 'buttons are gone');
  });

  testWidgets('a named product is shown with its link', (tester) async {
    final fake = await pumpChat(tester);
    await ask(tester, 'what is popular?');
    expect(find.text('Rose Tea  \$4.50'), findsOneWidget);
    expect(find.textContaining('/shop#product/7'), findsOneWidget);
    await ask(tester, 'delivery?');
    expect((fake.chats.last['history'] as List).last, {
      'from': 'helper',
      'text': 'Try our Rose Tea.',
    });
  });

  testWidgets('an offer is shown with its link', (tester) async {
    await pumpChat(tester);
    await ask(tester, 'any sale?');
    expect(find.text('Discount: Heels'), findsOneWidget);
    expect(find.textContaining('/shop#shop/Shoes'), findsOneWidget);
  });

  testWidgets('the next question carries what was said before', (tester) async {
    final fake = await pumpChat(tester);
    await ask(tester, 'delivery?');
    await ask(tester, 'and the fee?');
    final history = fake.chats.last['history'] as List;
    expect(history, [
      {'from': 'customer', 'text': 'delivery?'},
      {'from': 'helper', 'text': 'We call you to arrange delivery.'},
    ]);
  });

  testWidgets('when nothing can answer, the form asks for a way to reach you', (
    tester,
  ) async {
    final fake = await pumpChat(tester);
    await ask(tester, 'custom gift boxes?');
    expect(find.textContaining('I am not sure about that one'), findsOneWidget);
    await tester.tap(find.text('Ask the team'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Add your name and a phone'), findsOneWidget);
    expect(fake.notes, isEmpty);

    await tester.enterText(find.widgetWithText(TextField, 'Your name'), 'Dara');
    await tester.enterText(
      find.widgetWithText(TextField, 'or Telegram name'),
      '@dara_k',
    );
    await tester.tap(find.text('Ask the team'));
    await tester.pumpAndSettle();
    final note = fake.notes.single;
    expect(note['name'], 'Dara');
    expect(note['telegram'], '@dara_k');
    expect(note['subject'], 'App chat');
    expect(note['message'], contains('Customer: custom gift boxes?'));
    expect(note['message'], contains('Helper: I am not sure'));
    expect(find.textContaining('We got your message'), findsOneWidget);
    expect(find.text('Ask the team'), findsNothing);
  });

  testWidgets('a problem answer is shown and also offers the form', (
    tester,
  ) async {
    await pumpChat(tester);
    await ask(tester, 'I have a problem');
    expect(find.text('I am sorry about that.'), findsOneWidget);
    expect(find.text('Ask the team'), findsOneWidget);
  });

  testWidgets('an empty question sends nothing', (tester) async {
    final fake = await pumpChat(tester);
    await ask(tester, '   ');
    expect(fake.chats, isEmpty);
  });
}
