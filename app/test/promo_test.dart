import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:peace_lily/api.dart';
import 'package:peace_lily/bag_screen.dart';
import 'package:peace_lily/models.dart';
import 'package:peace_lily/product_screen.dart';
import 'package:peace_lily/share_widgets.dart';
import 'package:peace_lily/state.dart';

/// A pretend shop server. `WELCOME10` takes 10% off, `BIG` wants a bigger bag, anything else is not valid.
class FakeShop {
  final requests = <String>[];
  Map<String, dynamic>? lastOrder;

  Future<http.Response> handle(http.Request request) async {
    requests.add('${request.method} ${request.url.path}');
    final body = request.body.isEmpty
        ? <String, dynamic>{}
        : jsonDecode(request.body) as Map<String, dynamic>;
    if (request.url.path == '/api/shop/promo/check') {
      final items = (body['items'] as List).cast<Map<String, dynamic>>();
      final subtotal = items.fold<double>(
        0,
        (sum, i) => sum + 20.0 * (i['quantity'] as int),
      );
      final code = (body['code'] as String).toUpperCase();
      if (code == 'BIG' && subtotal < 100) {
        return _json({
          'error': 'Add \$60.00 more to your bag to use this code.',
        }, 400);
      }
      if (code != 'WELCOME10') {
        return _json({
          'error': 'That promo code is not valid. Check it and try again.',
        }, 400);
      }
      final discount = (subtotal * 0.1 * 100).round() / 100;
      return _json({
        'code': code,
        'type': 'PERCENT',
        'value': 10,
        'subtotal': subtotal,
        'discount': discount,
        'total': subtotal - discount,
      });
    }
    if (request.url.path == '/api/shop/orders') {
      lastOrder = body;
      return _json({
        'id': 5,
        'orderNumber': 'SO-00005',
        'totalAmount': 36,
        'discountCode': body['promoCode'] ?? '',
        'discountAmount': body['promoCode'] == null ? 0 : 4,
      }, 201);
    }
    return _json({'error': 'Not found'}, 404);
  }

  http.Response _json(Object body, [int status = 200]) => http.Response(
    jsonEncode(body),
    status,
    headers: {'content-type': 'application/json'},
  );
}

AppState stateWith(FakeShop shop) {
  final state = AppState(ShopApi(client: MockClient(shop.handle)));
  state.catalog = Catalog.fromJson({
    'products': [
      {
        'id': 7,
        'name': 'Rose dress',
        'unitPrice': 20,
        'shopCategory': 'Dresses',
        'available': true,
      },
    ],
    'business': {'name': 'Peace LiLy'},
  });
  state.customer = Customer(
    name: 'Dara',
    email: 'dara@example.com',
    phone: '012345678',
    address: 'Street 1',
  );
  state.setQuantity(7, 2);
  return state;
}

Future<void> pumpBag(WidgetTester tester, AppState state) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        // The app rebuilds screens when the shared state changes; so does this.
        body: ListenableBuilder(
          listenable: state,
          builder: (_, _) =>
              BagScreen(state: state, onSignIn: () {}, onBrowse: () {}),
        ),
      ),
    ),
  );
}

void main() {
  test('an order shows the promo code and what it took off', () {
    final order = Order.fromJson({
      'orderNumber': 'SO-00009',
      'status': 'OPEN',
      'createdAt': '2026-01-02T12:00:00Z',
      'totalAmount': 36,
      'discountCode': 'WELCOME10',
      'discountAmount': 4,
      'items': [],
    });
    expect(order.discountCode, 'WELCOME10');
    expect(order.discountAmount, 4);
    // An order from before promo codes has no discount.
    final old = Order.fromJson({
      'orderNumber': 'SO-00001',
      'status': 'OPEN',
      'createdAt': '2026-01-02T12:00:00Z',
      'totalAmount': 10,
      'items': [],
    });
    expect(old.discountCode, '');
    expect(old.discountAmount, 0);
  });

  test(
    'the bag asks the server about a code, and asks again when the bag changes',
    () async {
      final shop = FakeShop();
      final state = stateWith(shop);
      expect(state.bagTotal, 40);

      expect(await state.applyPromo(' welcome10 '), isTrue);
      expect(state.promo!.code, 'WELCOME10');
      expect(state.promoIsCurrent, isTrue);
      expect(state.bagPayable, 36);

      state.setQuantity(7, 3);
      expect(
        state.promoIsCurrent,
        isFalse,
        reason: 'the old price is not trusted',
      );
      await Future<void>.delayed(Duration.zero);
      await Future<void>.delayed(Duration.zero);
      expect(state.promoIsCurrent, isTrue);
      expect(state.bagPayable, 54);

      state.removePromo();
      expect(state.bagPayable, 60);
    },
  );

  test('a code the server refuses shows its plain-English reason', () async {
    final state = stateWith(FakeShop());
    expect(await state.applyPromo('nope'), isFalse);
    expect(state.promo, isNull);
    expect(state.promoError, contains('not valid'));
    expect(await state.applyPromo('big'), isFalse);
    expect(state.promoError, contains('Add \$60.00 more'));
  });

  test(
    'the order is sent with the code only, never a discount amount',
    () async {
      final shop = FakeShop();
      final state = stateWith(shop);
      await state.applyPromo('WELCOME10');
      final placed = await state.placeOrder(
        phone: '012345678',
        address: 'Street 1',
        payment: 'Cash on delivery',
      );
      expect(shop.lastOrder!['promoCode'], 'WELCOME10');
      expect(shop.lastOrder!.containsKey('discountAmount'), isFalse);
      expect(shop.lastOrder!.containsKey('totalAmount'), isFalse);
      expect(placed.discountCode, 'WELCOME10');
      expect(placed.discountAmount, 4);
      expect(state.promo, isNull, reason: 'the code is used up for this bag');
    },
  );

  testWidgets(
    'the bag has a promo code box that shows the discount and the new total',
    (tester) async {
      final shop = FakeShop();
      final state = stateWith(shop);
      await pumpBag(tester, state);

      expect(find.text('Promo code'), findsOneWidget);
      await tester.enterText(find.byType(TextField).first, 'nope');
      await tester.tap(find.text('Apply'));
      await tester.pumpAndSettle();
      expect(find.textContaining('not valid'), findsOneWidget);

      await tester.enterText(find.byType(TextField).first, 'welcome10');
      await tester.tap(find.text('Apply'));
      await tester.pumpAndSettle();
      expect(find.text('Promo code WELCOME10 applied'), findsOneWidget);
      expect(find.text('Discount (WELCOME10)'), findsOneWidget);
      expect(find.text('-\$4.00'), findsOneWidget);
      expect(find.text('\$36.00'), findsOneWidget);
      expect(find.textContaining('Place order · \$36.00'), findsOneWidget);

      await tester.tap(find.text('Remove'));
      await tester.pumpAndSettle();
      expect(find.text('Promo code'), findsOneWidget);
      expect(find.textContaining('Place order · \$40.00'), findsOneWidget);
    },
  );

  test('a product link opens that product on the shop', () {
    expect(productLink(7), '$siteUrl/shop#product/7');
  });

  testWidgets('share offers to copy the link or open the share sheet', (
    tester,
  ) async {
    final copied = <String>[];
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          copied.add((call.arguments as Map)['text'] as String);
        }
        return null;
      },
    );
    addTearDown(
      () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        null,
      ),
    );
    final shared = <String>[];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          appBar: AppBar(
            actions: [
              ShareButton(
                title: 'Rose dress',
                link: productLink(7),
                onShare: (text) async => shared.add(text),
              ),
            ],
          ),
        ),
      ),
    );

    await tester.tap(find.byTooltip('Share this product'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Copy link'));
    await tester.pumpAndSettle();
    expect(copied, [productLink(7)]);
    expect(find.text('Link copied'), findsOneWidget);

    await tester.tap(find.byTooltip('Share this product'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Share with a friend…'));
    await tester.pumpAndSettle();
    expect(shared.single, contains(productLink(7)));
  });

  testWidgets('the product page has a share button', (tester) async {
    final state = stateWith(FakeShop());
    await tester.pumpWidget(
      MaterialApp(
        home: ProductScreen(state: state, item: state.catalog!.items.first),
      ),
    );
    expect(find.byTooltip('Share this product'), findsOneWidget);
  });
}
