// Plain data classes that match the shop API, and the grouping of products into shop items.

class Variant {
  Variant({
    required this.id,
    required this.name,
    required this.price,
    required this.section,
    required this.size,
    required this.color,
    required this.description,
    required this.available,
    this.imageUrl,
  });

  final int id;
  final String name;
  final double price;
  final String section;
  final String size;
  final String color;
  final String description;
  final bool available;
  final String? imageUrl;

  factory Variant.fromJson(Map<String, dynamic> json) => Variant(
    id: json['id'] as int,
    name: json['name'] as String,
    price: (json['unitPrice'] as num).toDouble(),
    section: (json['shopCategory'] ?? '') as String,
    size: (json['size'] ?? '') as String,
    color: (json['color'] ?? '') as String,
    description: (json['description'] ?? '') as String,
    available: json['available'] as bool? ?? false,
    imageUrl: json['imageUrl'] as String?,
  );
}

/// Products that share a name and section are one shop item with several colors and sizes.
class ShopItem {
  ShopItem(this.variants);

  final List<Variant> variants;

  Variant get first =>
      variants.firstWhere((v) => v.available, orElse: () => variants.first);
  int get id => variants.map((v) => v.id).reduce((a, b) => a < b ? a : b);
  String get name => first.name;
  String get section => first.section;
  double get price =>
      variants.map((v) => v.price).reduce((a, b) => a < b ? a : b);
  bool get hasPriceRange => variants.map((v) => v.price).toSet().length > 1;
  bool get available => variants.any((v) => v.available);
  String? get imageUrl => variants
      .map((v) => v.imageUrl)
      .firstWhere((u) => u != null, orElse: () => null);
  String get description => variants
      .map((v) => v.description)
      .firstWhere((d) => d.isNotEmpty, orElse: () => '');
  List<String> get colors {
    if (!variants.any((v) => v.color.isNotEmpty)) return [];
    final sorted = [...variants]..sort((a, b) => a.id.compareTo(b.id));
    return sorted.map((v) => v.color).toSet().toList();
  }

  List<String> get sizes =>
      variants.map((v) => v.size).where((s) => s.isNotEmpty).toSet().toList();
}

const _sizeOrder = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];

int _bySize(Variant a, Variant b) {
  final x = _sizeOrder.indexOf(a.size.toUpperCase());
  final y = _sizeOrder.indexOf(b.size.toUpperCase());
  return x != -1 && y != -1 ? x - y : a.size.compareTo(b.size);
}

List<ShopItem> groupProducts(List<Variant> products) {
  final groups = <String, List<Variant>>{};
  for (final p in products) {
    groups
        .putIfAbsent('${p.section}|${p.name.trim().toLowerCase()}', () => [])
        .add(p);
  }
  return groups.values
      .map((variants) => ShopItem([...variants]..sort(_bySize)))
      .toList();
}

class Catalog {
  Catalog({
    required this.items,
    required this.slideUrls,
    required this.businessName,
    required this.phone,
    required this.email,
    required this.hasKhqr,
    required this.khqrUrl,
    required this.banks,
    this.google = false,
    this.facebook = false,
  });

  final List<ShopItem> items;
  final List<String> slideUrls;
  final String businessName;
  final String phone;
  final String email;
  final bool hasKhqr;
  final String? khqrUrl;
  final List<String> banks;
  final bool google;
  final bool facebook;

  List<String> get sections {
    final seen = <String>[];
    for (final item in items) {
      if (item.section.isNotEmpty && !seen.contains(item.section)) {
        seen.add(item.section);
      }
    }
    return seen;
  }

  List<String> get paymentMethods => ['Cash on delivery', if (hasKhqr) 'KHQR'];

  factory Catalog.fromJson(Map<String, dynamic> json) {
    final business = (json['business'] ?? {}) as Map<String, dynamic>;
    final khqr = json['khqr'] as Map<String, dynamic>?;
    return Catalog(
      items: groupProducts(
        (json['products'] as List)
            .map((p) => Variant.fromJson(p as Map<String, dynamic>))
            .toList(),
      ),
      slideUrls: ((json['slides'] ?? []) as List)
          .map((s) => ((s as Map<String, dynamic>)['imageUrl'] ?? '') as String)
          .where((u) => u.isNotEmpty)
          .toList(),
      businessName: (business['name'] ?? 'Shop') as String,
      phone: (business['phone'] ?? '') as String,
      email: (business['email'] ?? '') as String,
      hasKhqr: khqr != null,
      khqrUrl: khqr?['imageUrl'] as String?,
      google:
          ((json['social'] ?? {}) as Map<String, dynamic>)['google'] == true,
      facebook:
          ((json['social'] ?? {}) as Map<String, dynamic>)['facebook'] == true,
      banks: ((json['banks'] ?? []) as List)
          .map((b) => (b as Map<String, dynamic>)['bank'] as String)
          .toList(),
    );
  }
}

class Customer {
  Customer({
    required this.name,
    required this.email,
    required this.phone,
    required this.address,
    this.loginPhone,
  });

  final String name;
  final String email;
  final String phone;
  final String address;
  final String? loginPhone;

  factory Customer.fromJson(Map<String, dynamic> json) => Customer(
    name: (json['name'] ?? '') as String,
    email: (json['email'] ?? '') as String,
    phone: (json['phone'] ?? '') as String,
    address: (json['address'] ?? '') as String,
    loginPhone: json['loginPhone'] as String?,
  );
}

class OrderLine {
  OrderLine(this.name, this.quantity, this.unitPrice, this.imageUrl);
  final String name;
  final int quantity;
  final double unitPrice;
  final String? imageUrl;
}

class Order {
  Order({
    required this.number,
    required this.status,
    required this.createdAt,
    required this.total,
    required this.paid,
    required this.payMethod,
    required this.lines,
  });

  final String number;
  final String status;
  final DateTime createdAt;
  final double total;
  final bool paid;
  final String payMethod;
  final List<OrderLine> lines;

  String get statusText =>
      const {
        'OPEN': 'Received',
        'PROCESSING': 'Being prepared',
        'FULFILLED': 'Completed',
        'CANCELLED': 'Cancelled',
      }[status] ??
      status;

  factory Order.fromJson(Map<String, dynamic> json) => Order(
    number: json['orderNumber'] as String,
    status: json['status'] as String,
    createdAt: DateTime.parse(json['createdAt'] as String).toLocal(),
    total: (json['totalAmount'] as num).toDouble(),
    paid: json['paid'] as bool? ?? false,
    payMethod: (json['payMethod'] ?? '') as String,
    lines: (json['items'] as List)
        .map((i) => i as Map<String, dynamic>)
        .map(
          (i) => OrderLine(
            i['productName'] as String,
            i['quantity'] as int,
            (i['unitPrice'] as num).toDouble(),
            i['imageUrl'] as String?,
          ),
        )
        .toList(),
  );
}

String money(double amount) => '\$${amount.toStringAsFixed(2)}';
