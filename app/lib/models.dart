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
    this.sku = '',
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
  final String sku;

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
    sku: (json['sku'] ?? '') as String,
  );
}

/// Products that share a name and section are one shop item with several colors and sizes.
class ShopItem {
  ShopItem(this.variants);

  final List<Variant> variants;

  Variant get first =>
      variants.firstWhere((v) => v.available, orElse: () => variants.first);
  int get id => variants.map((v) => v.id).reduce((a, b) => a < b ? a : b);
  int get newest => variants.map((v) => v.id).reduce((a, b) => a > b ? a : b);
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

class BankAccount {
  BankAccount(this.bank, this.accountName, this.accountNumber, this.demo);
  final String bank;
  final String accountName;
  final String accountNumber;
  final bool demo;

  factory BankAccount.fromJson(Map<String, dynamic> json) => BankAccount(
    json['bank'] as String,
    (json['accountName'] ?? '') as String,
    (json['accountNumber'] ?? '') as String,
    json['demo'] == true,
  );
}

/// A promotion picture on the home page, linking to a section.
class Slide {
  Slide({
    required this.imageUrl,
    this.label = '',
    this.title = '',
    this.text = '',
    this.section = '',
  });

  final String imageUrl;
  final String label;
  final String title;
  final String text;
  final String section;

  factory Slide.fromJson(Map<String, dynamic> json) => Slide(
    imageUrl: (json['imageUrl'] ?? '') as String,
    label: (json['label'] ?? '') as String,
    title: (json['title'] ?? '') as String,
    text: (json['text'] ?? '') as String,
    section: (json['section'] ?? '') as String,
  );
}

class Catalog {
  Catalog({
    required this.items,
    required this.slides,
    required this.businessName,
    required this.phone,
    required this.email,
    required this.hasKhqr,
    required this.khqrUrl,
    required this.khqrName,
    required this.banks,
    this.payway = false,
    this.paywayTest = false,
    this.demo = false,
    this.chat = const {},
    this.google = false,
    this.facebook = false,
    this.maintenance,
  });

  final List<ShopItem> items;
  final List<Slide> slides;

  /// The message to show while the shop is closed for maintenance, else null.
  final String? maintenance;
  final String businessName;
  final String phone;
  final String email;
  final bool hasKhqr;
  final String? khqrUrl;
  final String khqrName;
  final List<BankAccount> banks;
  final bool payway;
  final bool paywayTest;

  /// True on a demo shop: customers are told not to send real money.
  final bool demo;

  /// Chat links set in the admin Settings: telegram, whatsapp, facebook.
  final Map<String, String> chat;
  final bool google;
  final bool facebook;

  List<String> get sections {
    final seen = <String>[];
    for (final item in items) {
      if (item.section.isNotEmpty && !seen.contains(item.section)) {
        seen.add(item.section);
      }
    }
    // The same order as the website's menu (`shopSections`); anything new goes last.
    const order = ['Dresses', 'Clothing', 'Shoes', 'Skincare', 'Accessories'];
    int rank(String name) =>
        order.contains(name) ? order.indexOf(name) : order.length;
    return seen..sort((a, b) => rank(a).compareTo(rank(b)));
  }

  List<String> get paymentMethods => [
    'Cash on delivery',
    if (payway) 'ABA PayWay',
    for (final b in banks) b.bank,
    if (hasKhqr) 'KHQR',
  ];

  /// What the customer sees in the payment list.
  static String paymentLabel(String method) => switch (method) {
    'ABA PayWay' => 'ABA PayWay (confirmed automatically)',
    'KHQR' => 'KHQR (scan to pay)',
    'ABA' || 'Wing' || 'ACLEDA' => '$method bank transfer',
    _ => method,
  };

  factory Catalog.fromJson(Map<String, dynamic> json) {
    final business = (json['business'] ?? {}) as Map<String, dynamic>;
    final khqr = json['khqr'] as Map<String, dynamic>?;
    return Catalog(
      items: groupProducts(
        (json['products'] as List)
            .map((p) => Variant.fromJson(p as Map<String, dynamic>))
            .toList(),
      ),
      maintenance: json['maintenance'] as String?,
      slides: ((json['slides'] ?? []) as List)
          .map((s) => Slide.fromJson(s as Map<String, dynamic>))
          .where((s) => s.imageUrl.isNotEmpty)
          .toList(),
      businessName: (business['name'] ?? 'Shop') as String,
      phone: (business['phone'] ?? '') as String,
      email: (business['email'] ?? '') as String,
      hasKhqr: khqr != null,
      khqrUrl: khqr?['imageUrl'] as String?,
      khqrName: (khqr?['name'] ?? '') as String,
      demo: khqr?['demo'] == true,
      payway: json['payway'] != null,
      paywayTest: (json['payway'] as Map?)?['test'] == true,
      chat: {
        for (final key in const ['telegram', 'whatsapp', 'facebook'])
          if (((business[key] ?? '') as String).isNotEmpty)
            key: business[key] as String,
      },
      google: (json['social'] as Map?)?['google'] == true,
      facebook: (json['social'] as Map?)?['facebook'] == true,
      banks: ((json['banks'] ?? []) as List)
          .map((b) => BankAccount.fromJson(b as Map<String, dynamic>))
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
    this.social,
  });

  /// "Google" or "Facebook" when the customer has no password.
  final String? social;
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
    social: json['social'] as String?,
  );
}

class OrderLine {
  OrderLine(this.name, this.quantity, this.unitPrice, this.imageUrl);
  final String name;
  final int quantity;
  final double unitPrice;
  final String? imageUrl;
}

class Refund {
  Refund(this.amount, this.date, this.note);
  final double amount;
  final DateTime date;
  final String note;
}

class PlacedOrder {
  PlacedOrder(
    this.id,
    this.number,
    this.total,
    this.payment, {
    this.discountCode = '',
    this.discountAmount = 0,
  });
  final int id;
  final String number;

  /// What the customer pays, after any promo code.
  final double total;
  final String payment;
  final String discountCode;
  final double discountAmount;
}

/// What the server says a promo code takes off the bag. The server works this out, never the app.
class PromoQuote {
  PromoQuote({
    required this.code,
    required this.subtotal,
    required this.discount,
    required this.total,
  });
  final String code;
  final double subtotal;
  final double discount;
  final double total;

  factory PromoQuote.fromJson(Map<String, dynamic> json) => PromoQuote(
    code: json['code'] as String,
    subtotal: (json['subtotal'] as num).toDouble(),
    discount: (json['discount'] as num).toDouble(),
    total: (json['total'] as num).toDouble(),
  );
}

class PaywayQr {
  PaywayQr(this.image, this.deeplink, this.expiresAt, this.test);
  final String image; // data:image/...;base64,...
  final String deeplink;
  final DateTime expiresAt;
  final bool test;
}

class Order {
  Order({
    this.id = 0,
    required this.number,
    required this.status,
    required this.createdAt,
    required this.total,
    required this.paid,
    required this.payMethod,
    required this.lines,
    this.paymentRef = '',
    this.paymentIssue = '',
    this.refundRequest = '',
    this.refundReply = '',
    this.refund,
    this.canSendPaymentRef = false,
    this.canPayWithPayway = false,
    this.canRequestRefund = false,
    this.discountCode = '',
    this.discountAmount = 0,
  });

  final int id;
  final String discountCode;
  final double discountAmount;
  final String paymentRef;
  final String paymentIssue;
  final String refundRequest;
  final String refundReply;
  final Refund? refund;
  final bool canSendPaymentRef;
  final bool canPayWithPayway;
  final bool canRequestRefund;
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
    id: json['id'] as int? ?? 0,
    paymentRef: (json['paymentRef'] ?? '') as String,
    paymentIssue: (json['paymentIssue'] ?? '') as String,
    refundRequest: (json['refundRequest'] ?? '') as String,
    refundReply: (json['refundReply'] ?? '') as String,
    refund: json['refund'] == null
        ? null
        : Refund(
            ((json['refund'] as Map)['amount'] as num).toDouble(),
            DateTime.parse((json['refund'] as Map)['date'] as String).toLocal(),
            ((json['refund'] as Map)['note'] ?? '') as String,
          ),
    canSendPaymentRef: json['canSendPaymentRef'] == true,
    canPayWithPayway: json['canPayWithPayway'] == true,
    canRequestRefund: json['canRequestRefund'] == true,
    number: json['orderNumber'] as String,
    status: json['status'] as String,
    createdAt: DateTime.parse(json['createdAt'] as String).toLocal(),
    total: (json['totalAmount'] as num).toDouble(),
    discountCode: (json['discountCode'] ?? '') as String,
    discountAmount: (json['discountAmount'] as num? ?? 0).toDouble(),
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

/// One line of the chat with the shop's helper.
class ChatLine {
  const ChatLine({
    required this.fromCustomer,
    required this.text,
    this.products = const [],
    this.offers = const [],
  });
  final List<ChatOffer> offers;
  final bool fromCustomer;
  final String text;

  /// Products the answer names, shown as links under it. Not sent back to the server.
  final List<ChatProduct> products;

  Map<String, String> toJson() => {
    'from': fromCustomer ? 'customer' : 'helper',
    'text': text,
  };
}

/// The helper's answer. [reply] is null when nothing could answer, and [handoff] means a person should follow up.
class ChatReply {
  const ChatReply({
    this.reply,
    this.handoff = false,
    this.products = const [],
    this.offers = const [],
  });
  final List<ChatOffer> offers;
  final String? reply;
  final bool handoff;
  final List<ChatProduct> products;

  factory ChatReply.fromJson(Map<String, dynamic> json) => ChatReply(
    reply: json['reply'] as String?,
    handoff: json['handoff'] == true,
    offers: [
      for (final item in (json['offers'] as List?) ?? const [])
        ChatOffer.fromJson(item as Map<String, dynamic>),
    ],
    products: [
      for (final item in (json['products'] as List?) ?? const [])
        ChatProduct.fromJson(item as Map<String, dynamic>),
    ],
  );
}

/// A current offer in a chat answer: its words and the shop page with its products.
class ChatOffer {
  const ChatOffer({required this.title, required this.path});
  final String title;
  final String path;

  factory ChatOffer.fromJson(Map<String, dynamic> json) =>
      ChatOffer(title: json['title'] as String, path: json['path'] as String);
}

/// A product named in a chat answer.
class ChatProduct {
  const ChatProduct({
    required this.id,
    required this.name,
    required this.price,
  });
  final int id;
  final String name;
  final double price;

  factory ChatProduct.fromJson(Map<String, dynamic> json) => ChatProduct(
    id: json["id"] as int,
    name: json["name"] as String,
    price: (json["price"] as num).toDouble(),
  );
}
