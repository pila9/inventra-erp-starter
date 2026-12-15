import 'package:flutter/foundation.dart';

import 'api.dart';
import 'models.dart';

/// Everything the screens share: the shop, the signed-in customer and the bag.
class AppState extends ChangeNotifier {
  AppState(this.api);

  final ShopApi api;

  Catalog? catalog;
  String? catalogError;
  bool loadingCatalog = false;
  Customer? customer;
  bool ready = false;

  /// productId -> quantity.
  final Map<int, int> bag = {};

  static const maxPerProduct = 10;

  /// The promo code applied to the bag, as the server last priced it.
  PromoQuote? promo;
  String? promoError;
  bool checkingPromo = false;
  String _promoBagKey = '';

  /// Set when a screen wants the main tabs to show another tab (2 = bag). The root screen clears it.
  int? goToTab;

  void showBag() {
    goToTab = 2;
    notifyListeners();
  }

  Future<void> start() async {
    await api.loadToken();
    await Future.wait([loadCatalog(), _loadCustomer()]);
    ready = true;
    notifyListeners();
  }

  Future<void> _loadCustomer() async => customer = await api.account();

  Future<void> loadCatalog() async {
    loadingCatalog = true;
    catalogError = null;
    notifyListeners();
    try {
      catalog = await api.catalog();
    } on ApiError catch (error) {
      catalogError = error.message;
    }
    loadingCatalog = false;
    notifyListeners();
  }

  // --- Account ---

  Future<void> signIn(String login, String password) async {
    customer = await api.login(login, password);
    notifyListeners();
  }

  Future<void> register(String name, String login, String password) async {
    customer = await api.register(name: name, login: login, password: password);
    notifyListeners();
  }

  Future<void> signInWith(String provider) async {
    final signedIn = await api.socialSignIn(provider);
    if (signedIn != null) {
      customer = signedIn;
      notifyListeners();
    }
  }

  Future<void> signOut() async {
    await api.logout();
    customer = null;
    bag.clear();
    promo = null;
    promoError = null;
    notifyListeners();
  }

  Future<void> saveProfile(String name, String phone, String address) async {
    customer = await api.updateProfile(
      name: name,
      phone: phone,
      address: address,
    );
    notifyListeners();
  }

  // --- Bag ---

  int get bagCount => bag.values.fold(0, (a, b) => a + b);

  Variant? variantById(int id) {
    for (final item in catalog?.items ?? <ShopItem>[]) {
      for (final v in item.variants) {
        if (v.id == id) return v;
      }
    }
    return null;
  }

  double get bagTotal => bag.entries.fold(
    0.0,
    (sum, e) => sum + (variantById(e.key)?.price ?? 0) * e.value,
  );

  void addToBag(Variant variant, [int quantity = 1]) {
    bag[variant.id] = ((bag[variant.id] ?? 0) + quantity).clamp(
      1,
      maxPerProduct,
    );
    _bagChanged();
  }

  void setQuantity(int id, int quantity) {
    if (quantity <= 0) {
      bag.remove(id);
    } else {
      bag[id] = quantity.clamp(1, maxPerProduct);
    }
    _bagChanged();
  }

  // --- Promo code ---

  String get _bagKey {
    final entries = bag.entries.toList()
      ..sort((a, b) => a.key.compareTo(b.key));
    return entries.map((e) => '${e.key}x${e.value}').join(',');
  }

  /// True when the discount was priced for the bag as it is now.
  bool get promoIsCurrent => promo != null && _promoBagKey == _bagKey;

  /// What the customer will pay: the server's total with a code, else the bag price.
  double get bagPayable => promoIsCurrent ? promo!.total : bagTotal;

  /// Tries a code. Returns true when the server accepted it.
  Future<bool> applyPromo(String code) async {
    promoError = null;
    checkingPromo = true;
    notifyListeners();
    final key = _bagKey;
    try {
      promo = await api.checkPromo(code.trim(), Map.of(bag));
      _promoBagKey = key;
      return true;
    } on ApiError catch (error) {
      promoError = error.message;
      return false;
    } finally {
      checkingPromo = false;
      notifyListeners();
    }
  }

  void removePromo() {
    promo = null;
    promoError = null;
    notifyListeners();
  }

  void _bagChanged() {
    notifyListeners();
    if (promo != null) _refreshPromo();
  }

  /// The bag changed, so the server prices the code again, and the code is dropped if it no longer fits.
  Future<void> _refreshPromo() async {
    final key = _bagKey;
    if (bag.isEmpty) return removePromo();
    try {
      final quote = await api.checkPromo(promo!.code, Map.of(bag));
      if (key == _bagKey && promo != null) {
        promo = quote;
        _promoBagKey = key;
      }
    } on ApiError catch (error) {
      if (key == _bagKey) {
        promo = null;
        promoError = error.message;
      }
    }
    notifyListeners();
  }

  Future<PlacedOrder> placeOrder({
    required String phone,
    required String address,
    required String payment,
    String notes = '',
  }) async {
    final placed = await api.placeOrder(
      quantities: Map.of(bag),
      phone: phone,
      address: address,
      payment: payment,
      notes: notes,
      promoCode: promoIsCurrent ? promo!.code : null,
    );
    bag.clear();
    promo = null;
    promoError = null;
    // The server remembers the delivery details for next time.
    customer = Customer(
      name: customer!.name,
      email: customer!.email,
      phone: phone,
      address: address,
      loginPhone: customer!.loginPhone,
      social: customer!.social,
    );
    notifyListeners();
    return placed;
  }
}
