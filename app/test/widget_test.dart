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
}
