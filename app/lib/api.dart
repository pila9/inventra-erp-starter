import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';
import 'package:flutter_web_auth_2/flutter_web_auth_2.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import 'models.dart';

/// Where the shop server lives. Build with `--dart-define=API_URL=http://10.0.2.2:3002` to use a local server
/// from the Android emulator (iPhone simulator can use http://localhost:3002).
const siteUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'https://inventra-erp-starter.vercel.app',
);

class ApiError implements Exception {
  ApiError(this.message, {this.status = 0});
  final String message;
  final int status;
  @override
  String toString() => message;
}

String absoluteUrl(String path) =>
    path.startsWith('http') ? path : '$siteUrl$path';

/// The web address that opens this product on the shop, for sharing with a friend.
String productLink(int productId) => '$siteUrl/shop#product/$productId';

class ShopApi {
  ShopApi({http.Client? client, FlutterSecureStorage? storage})
    : _client = client ?? http.Client(),
      _storage = storage ?? const FlutterSecureStorage();

  final http.Client _client;
  final FlutterSecureStorage _storage;
  String? _token;

  static const _tokenKey = 'shop_token';

  Future<void> loadToken() async =>
      _token = await _storage.read(key: _tokenKey);

  bool get hasToken => _token != null;

  Future<void> _saveToken(String? token) async {
    _token = token;
    if (token == null) {
      await _storage.delete(key: _tokenKey);
    } else {
      await _storage.write(key: _tokenKey, value: token);
    }
  }

  Future<dynamic> _send(String method, String path, [Object? body]) async {
    final request = http.Request(method, Uri.parse('$siteUrl/api$path'))
      ..headers['content-type'] = 'application/json'
      ..headers['x-shop-client'] = 'app';
    if (_token != null) request.headers['authorization'] = 'Bearer $_token';
    if (body != null) request.body = jsonEncode(body);
    final http.Response response;
    try {
      response = await http.Response.fromStream(
        await _client.send(request).timeout(const Duration(seconds: 30)),
      );
    } catch (_) {
      throw ApiError(
        'Cannot reach the shop. Check your internet and try again.',
      );
    }
    final data = response.body.isEmpty ? null : jsonDecode(response.body);
    if (response.statusCode >= 400) {
      final message = data is Map && data['error'] is String
          ? data['error'] as String
          : 'Something went wrong.';
      throw ApiError(message, status: response.statusCode);
    }
    return data;
  }

  Future<Catalog> catalog() async =>
      Catalog.fromJson(await _send('GET', '/shop') as Map<String, dynamic>);

  /// The signed-in customer, or null. A token the server no longer accepts is dropped.
  Future<Customer?> account() async {
    if (_token == null) return null;
    try {
      final data = await _send('GET', '/shop/account') as Map<String, dynamic>;
      final customer = data['customer'];
      return customer == null
          ? null
          : Customer.fromJson(customer as Map<String, dynamic>);
    } on ApiError catch (error) {
      if (error.status == 401) await _saveToken(null);
      return null;
    }
  }

  Future<Customer> _signedIn(dynamic data) async {
    final map = data as Map<String, dynamic>;
    await _saveToken(map['token'] as String?);
    return Customer.fromJson(map['customer'] as Map<String, dynamic>);
  }

  Future<Customer> login(String login, String password) async => _signedIn(
    await _send('POST', '/shop/account/login', {
      'login': login,
      'password': password,
    }),
  );

  Future<Customer> register({
    required String name,
    required String login,
    required String password,
  }) {
    final isEmail = login.contains('@');
    return _send('POST', '/shop/account/register', {
      'name': name,
      if (isEmail) 'email': login else 'phone': login,
      'password': password,
    }).then(_signedIn);
  }

  /// Google or Facebook sign-in in the phone's own secure browser sheet.
  /// The browser is sent back with a one-time code; only this app, which keeps the secret [verifier], can swap it
  /// for a sign-in token. Returns null if the customer closed the sheet.
  Future<Customer?> socialSignIn(String provider) async {
    final bytes = List<int>.generate(32, (_) => Random.secure().nextInt(256));
    final verifier = base64Url.encode(bytes).replaceAll('=', '');
    final challenge = base64Url
        .encode(sha256.convert(utf8.encode(verifier)).bytes)
        .replaceAll('=', '');
    final String result;
    try {
      result = await FlutterWebAuth2.authenticate(
        url: '$siteUrl/api/shop/auth/$provider?app=$challenge',
        callbackUrlScheme: 'peacelily',
      );
    } catch (_) {
      return null; // closed or cancelled
    }
    final query = Uri.parse(result).queryParameters;
    final problem = query['error'];
    if (problem != null) {
      throw ApiError(
        const {
              'cancelled': 'Sign-in was cancelled.',
              'email-used': 'That email already has a shop account. Sign in with your password instead.',
            }[problem] ??
            'Sign-in did not work. Please try again.',
      );
    }
    final code = query['code'];
    if (code == null) throw ApiError('Sign-in did not work. Please try again.');
    final data = await _send('POST', '/shop/auth/app-exchange', {
      'code': code,
      'verifier': verifier,
    });
    await _saveToken((data as Map<String, dynamic>)['token'] as String);
    return account();
  }

  Future<void> logout() async {
    try {
      await _send('POST', '/shop/account/logout');
    } finally {
      await _saveToken(null);
    }
  }

  Future<Customer> updateProfile({
    required String name,
    required String phone,
    required String address,
  }) async {
    final data = await _send('PATCH', '/shop/account', {
      'name': name,
      'phone': phone,
      'address': address,
    });
    return Customer.fromJson(
      (data as Map<String, dynamic>)['customer'] as Map<String, dynamic>,
    );
  }

  Future<List<Order>> orders() async {
    final data = await _send('GET', '/shop/account/orders') as List;
    return data.map((o) => Order.fromJson(o as Map<String, dynamic>)).toList();
  }

  Future<PlacedOrder> placeOrder({
    required Map<int, int> quantities,
    required String phone,
    required String address,
    required String payment,
    String notes = '',
    String? promoCode,
  }) async {
    final data = await _send('POST', '/shop/orders', {
      'phone': phone,
      'address': address,
      'payment': payment,
      'notes': notes,
      'promoCode': ?promoCode,
      'items': [
        for (final e in quantities.entries)
          {'productId': e.key, 'quantity': e.value},
      ],
    }) as Map<String, dynamic>;
    return PlacedOrder(
      data['id'] as int,
      data['orderNumber'] as String,
      (data['totalAmount'] as num).toDouble(),
      payment,
      discountCode: (data['discountCode'] ?? '') as String,
      discountAmount: (data['discountAmount'] as num? ?? 0).toDouble(),
    );
  }

  /// Asks what a promo code would take off this bag. Throws an [ApiError] in plain words when it cannot be used.
  Future<PromoQuote> checkPromo(String code, Map<int, int> quantities) async {
    final data = await _send('POST', '/shop/promo/check', {
      'code': code,
      'items': [
        for (final e in quantities.entries)
          {'productId': e.key, 'quantity': e.value},
      ],
    }) as Map<String, dynamic>;
    return PromoQuote.fromJson(data);
  }

  /// A new ABA PayWay QR code for an order.
  Future<PaywayQr> paywayQr(int orderId) async {
    final data = await _send(
      'POST',
      '/shop/account/orders/$orderId/payway',
    ) as Map<String, dynamic>;
    return PaywayQr(
      data['qrImage'] as String,
      (data['deeplink'] ?? '') as String,
      DateTime.parse(data['expiresAt'] as String),
      data['test'] == true,
    );
  }

  /// True once the bank has confirmed the payment.
  Future<bool> paywayPaid(int orderId) async {
    final data = await _send(
      'POST',
      '/shop/account/orders/$orderId/payway/check',
    ) as Map<String, dynamic>;
    return data['paid'] == true;
  }

  Future<void> paymentSent(int orderId, String paymentRef) => _send(
    'POST',
    '/shop/account/orders/$orderId/payment-sent',
    {'paymentRef': paymentRef},
  );

  Future<void> requestRefund(int orderId, String message) => _send(
    'POST',
    '/shop/account/orders/$orderId/refund-request',
    {'message': message},
  );

  Future<void> changePassword(String current, String next) => _send(
    'POST',
    '/shop/account/password',
    {'currentPassword': current, 'newPassword': next},
  );

  Future<void> sendMessage({
    required String name,
    String phone = '',
    String telegram = '',
    String email = '',
    String subject = '',
    required String message,
  }) => _send('POST', '/shop/messages', {
    'name': name,
    'phone': phone,
    'telegram': telegram,
    'email': email,
    if (subject.isNotEmpty) 'subject': subject,
    'message': message,
  });

  /// Asks the shop's chat helper. Sends the last few lines so it knows what was said.
  Future<ChatReply> chat(String message, List<ChatLine> history) async {
    final recent = history.length > 6
        ? history.sublist(history.length - 6)
        : history;
    final data = await _send('POST', '/shop/chat', {
      'message': message,
      'history': [for (final line in recent) line.toJson()],
    });
    return ChatReply.fromJson(data as Map<String, dynamic>);
  }
}
