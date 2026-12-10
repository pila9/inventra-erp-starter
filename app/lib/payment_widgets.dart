// The ways to pay after an order is placed, shared by the thank-you page and "My orders".
import 'dart:async';
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'api.dart';
import 'models.dart';
import 'theme.dart';
import 'widgets.dart';

class DemoWarning extends StatelessWidget {
  const DemoWarning(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 8),
    padding: const EdgeInsets.all(10),
    decoration: BoxDecoration(
      color: const Color(0xFFFFF4D6),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Text(text, style: const TextStyle(fontWeight: FontWeight.w600)),
  );
}

/// The shop's KHQR code, with what to pay and which order it is for.
class KhqrBox extends StatelessWidget {
  const KhqrBox({
    super.key,
    required this.catalog,
    required this.amount,
    required this.orderNumber,
  });
  final Catalog catalog;
  final double amount;
  final String orderNumber;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      if (catalog.demo)
        const DemoWarning('This is a demo shop. Do not send real money.'),
      SizedBox(
        height: 260,
        child: ShopImage(catalog.khqrUrl, fit: BoxFit.contain),
      ),
      const SizedBox(height: 8),
      Text(
        'Scan with your bank app and pay ${money(amount)} to ${catalog.khqrName}.\n'
        'Write $orderNumber in the remark. We check the payment before we send your order.',
        textAlign: TextAlign.center,
      ),
    ],
  );
}

/// Where to send a bank transfer, how much, and which order it is for.
class BankBox extends StatefulWidget {
  const BankBox({
    super.key,
    required this.account,
    required this.amount,
    required this.orderNumber,
  });
  final BankAccount account;
  final double amount;
  final String orderNumber;

  @override
  State<BankBox> createState() => _BankBoxState();
}

class _BankBoxState extends State<BankBox> {
  bool _copied = false;

  Widget _row(String label, String value, {Widget? trailing}) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 3),
    child: Row(
      children: [
        SizedBox(width: 120, child: Text(label)),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
        ?trailing,
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final a = widget.account;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (a.demo)
          const DemoWarning('This is a demo shop. Do not send real money.'),
        _row('Bank', a.bank),
        _row('Account name', a.accountName),
        _row(
          'Account number',
          a.accountNumber,
          trailing: TextButton(
            onPressed: () async {
              await Clipboard.setData(ClipboardData(text: a.accountNumber));
              if (mounted) setState(() => _copied = true);
            },
            child: Text(_copied ? 'Copied' : 'Copy'),
          ),
        ),
        _row('Amount', money(widget.amount)),
        _row('Remark', widget.orderNumber),
      ],
    );
  }
}

/// Shows an ABA PayWay QR and watches until the payment is confirmed.
class PaywayBox extends StatefulWidget {
  const PaywayBox({
    super.key,
    required this.api,
    required this.orderId,
    this.onPaid,
  });
  final ShopApi api;
  final int orderId;
  final VoidCallback? onPaid;

  @override
  State<PaywayBox> createState() => _PaywayBoxState();
}

class _PaywayBoxState extends State<PaywayBox> {
  PaywayQr? _qr;
  String _state = 'idle'; // idle, waiting, paid, expired
  bool _busy = false;
  String? _error;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _start() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final qr = await widget.api.paywayQr(widget.orderId);
      if (!mounted) return;
      setState(() {
        _qr = qr;
        _state = 'waiting';
      });
      _schedule();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  // One check at a time: the next is planned only after this one answers.
  void _schedule() {
    _timer?.cancel();
    _timer = Timer(const Duration(seconds: 5), () async {
      var paid = false;
      try {
        paid = await widget.api.paywayPaid(widget.orderId);
      } catch (_) {
        // A failed check is not a failed payment; try again.
      }
      if (!mounted || _state != 'waiting') return;
      if (paid) {
        setState(() => _state = 'paid');
        widget.onPaid?.call();
      } else if (DateTime.now().isAfter(_qr!.expiresAt)) {
        setState(() => _state = 'expired');
      } else {
        _schedule();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_state == 'paid') {
      return const Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.check_circle, color: AppColors.rose),
          SizedBox(width: 8),
          Flexible(child: Text('Payment received. Thank you!')),
        ],
      );
    }
    final qr = _qr;
    if (qr != null && _state == 'waiting') {
      return Column(
        children: [
          if (qr.test) const DemoWarning('Test mode. Do not send real money.'),
          Image.memory(
            base64Decode(qr.image.substring(qr.image.indexOf(',') + 1)),
            height: 260,
            fit: BoxFit.contain,
          ),
          if (qr.deeplink.isNotEmpty)
            OutlinedButton(
              onPressed: () => launchUrl(
                Uri.parse(qr.deeplink),
                mode: LaunchMode.externalApplication,
              ),
              child: const Text('Open ABA Mobile'),
            ),
          const SizedBox(height: 8),
          const Text('Waiting for your payment… keep this page open.'),
        ],
      );
    }
    return Column(
      children: [
        if (_state == 'expired') const Text('That code expired.'),
        FilledButton(
          onPressed: _busy ? null : _start,
          child: Text(_busy ? 'Please wait…' : 'Pay now with ABA PayWay'),
        ),
        if (_error != null) ErrorText(_error!),
      ],
    );
  }
}

/// "I have paid": sends the transaction number so staff can find the money in their bank.
class PaymentSentForm extends StatefulWidget {
  const PaymentSentForm({
    super.key,
    required this.api,
    required this.orderId,
    required this.sent,
    required this.onSent,
  });
  final ShopApi api;
  final int orderId;
  final bool sent;
  final Future<void> Function() onSent;

  @override
  State<PaymentSentForm> createState() => _PaymentSentFormState();
}

class _PaymentSentFormState extends State<PaymentSentForm> {
  final _ref = TextEditingController();
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _ref.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final text = _ref.text.trim();
    if (text.length < 4) {
      setState(
        () => _error = 'Enter the transaction number from your receipt.',
      );
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.api.paymentSent(widget.orderId, text);
      await widget.onSent();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const SizedBox(height: 8),
      TextField(
        controller: _ref,
        maxLength: 60,
        decoration: InputDecoration(
          labelText: widget.sent
              ? 'Send a different transaction number'
              : 'Paid? Enter the transaction number',
          hintText: 'From your bank receipt',
        ),
      ),
      if (_error != null) ErrorText(_error!),
      FilledButton(
        onPressed: _saving ? null : _submit,
        child: Text(_saving ? 'Please wait…' : 'I have paid'),
      ),
    ],
  );
}

/// Lets a customer ask for their money back. Staff answer from the admin Orders page.
class RefundForm extends StatefulWidget {
  const RefundForm({
    super.key,
    required this.api,
    required this.orderId,
    required this.onSent,
  });
  final ShopApi api;
  final int orderId;
  final Future<void> Function() onSent;

  @override
  State<RefundForm> createState() => _RefundFormState();
}

class _RefundFormState extends State<RefundForm> {
  final _message = TextEditingController();
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _message.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final text = _message.text.trim();
    if (text.isEmpty) {
      setState(() => _error = 'Tell us what happened.');
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.api.requestRefund(widget.orderId, text);
      await widget.onSent();
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => ExpansionTile(
    title: const Text('Ask for a refund'),
    tilePadding: EdgeInsets.zero,
    children: [
      TextField(
        controller: _message,
        maxLines: 3,
        maxLength: 300,
        decoration: const InputDecoration(labelText: 'What happened?'),
      ),
      if (_error != null) ErrorText(_error!),
      Align(
        alignment: Alignment.centerLeft,
        child: OutlinedButton(
          onPressed: _saving ? null : _submit,
          child: Text(_saving ? 'Please wait…' : 'Send request'),
        ),
      ),
    ],
  );
}

/// Buttons that open a chat with the shop. Shows only the ones set in Settings.
class ChatLinks extends StatelessWidget {
  const ChatLinks(this.chat, {super.key});
  final Map<String, String> chat;

  @override
  Widget build(BuildContext context) {
    const labels = {
      'telegram': 'Telegram',
      'whatsapp': 'WhatsApp',
      'facebook': 'Facebook',
    };
    return Wrap(
      spacing: 8,
      children: [
        for (final e in chat.entries)
          OutlinedButton(
            onPressed: () => launchUrl(
              Uri.parse(e.value),
              mode: LaunchMode.externalApplication,
            ),
            child: Text(labels[e.key] ?? e.key),
          ),
      ],
    );
  }
}
