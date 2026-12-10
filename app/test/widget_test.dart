import 'package:flutter_test/flutter_test.dart';
import 'package:peace_lily/models.dart';

Variant variant(
  int id,
  String name,
  String size,
  String color,
  double price, {
  bool available = true,
}) => Variant(
  id: id,
  name: name,
  price: price,
  section: 'Dresses',
  size: size,
  color: color,
  description: '',
  available: available,
);

void main() {
  test('products with the same name and section become one shop item', () {
    final items = groupProducts([
      variant(3, 'Rose dress', 'L', 'Rose', 30),
      variant(1, 'Rose dress', 'S', 'Rose', 25),
      variant(2, 'Rose dress', 'M', 'Blue', 25, available: false),
      variant(4, 'Other dress', 'S', '', 10),
    ]);
    expect(items.length, 2);
    final rose = items.firstWhere((i) => i.name == 'Rose dress');
    expect(rose.id, 1);
    expect(rose.price, 25);
    expect(rose.hasPriceRange, isTrue);
    expect(rose.sizes, ['S', 'M', 'L']);
    expect(rose.colors, ['Rose', 'Blue']);
    expect(rose.available, isTrue);
  });

  test('an order is read from the server reply', () {
    final order = Order.fromJson({
      'orderNumber': 'SO-00007',
      'status': 'PROCESSING',
      'createdAt': '2026-01-02T12:00:00Z',
      'totalAmount': 50,
      'paid': false,
      'payMethod': 'Cash on delivery',
      'items': [
        {
          'productName': 'Rose dress',
          'quantity': 2,
          'unitPrice': 25,
          'imageUrl': null,
        },
      ],
    });
    expect(order.statusText, 'Being prepared');
    expect(order.lines.single.quantity, 2);
    expect(money(order.total), '\$50.00');
  });

  test('the shop lists every way to pay that is switched on', () {
    final catalog = Catalog.fromJson({
      'products': [],
      'khqr': {'name': 'Peace LiLy', 'imageUrl': '/khqr', 'demo': false},
      'banks': [
        {'bank': 'ABA', 'accountName': 'Lily', 'accountNumber': '123'},
      ],
      'payway': {'test': true},
      'business': {'name': 'Peace LiLy', 'telegram': 'https://t.me/x'},
    });
    expect(catalog.paymentMethods, [
      'Cash on delivery',
      'ABA PayWay',
      'ABA',
      'KHQR',
    ]);
    expect(catalog.banks.single.accountNumber, '123');
    expect(catalog.chat.keys, ['telegram']);
    expect(Catalog.paymentLabel('ABA'), 'ABA bank transfer');
  });

  test('an order tells the app what the customer can do next', () {
    final order = Order.fromJson({
      'id': 9,
      'orderNumber': 'SO-00009',
      'status': 'OPEN',
      'createdAt': '2026-01-02T12:00:00Z',
      'totalAmount': 10,
      'items': [],
      'canSendPaymentRef': true,
      'canRequestRefund': false,
      'paymentRef': 'TX1234',
      'refund': {'amount': 5, 'date': '2026-01-03T00:00:00Z', 'note': 'Sorry'},
    });
    expect(order.id, 9);
    expect(order.canSendPaymentRef, isTrue);
    expect(order.canPayWithPayway, isFalse);
    expect(order.refund!.amount, 5);
  });
}
