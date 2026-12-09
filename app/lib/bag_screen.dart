import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'models.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

class BagScreen extends StatefulWidget {
  const BagScreen({
    super.key,
    required this.state,
    required this.onSignIn,
    required this.onBrowse,
  });
  final AppState state;
  final VoidCallback onSignIn;
  final VoidCallback onBrowse;

  @override
  State<BagScreen> createState() => _BagScreenState();
}

class _BagScreenState extends State<BagScreen> {
  final _formKey = GlobalKey<FormState>();
  final _phone = TextEditingController();
  final _address = TextEditingController();
  String _payment = 'Cash on delivery';
  bool _saving = false;
  String? _error;
  String? _placed; // order number after checkout

  @override
  void dispose() {
    _phone.dispose();
    _address.dispose();
    super.dispose();
  }

  Future<void> _place() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final number = await widget.state.placeOrder(
        phone: _phone.text.trim(),
        address: _address.text.trim(),
        payment: _payment,
      );
      setState(() => _placed = number);
    } on ApiError catch (error) {
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    final catalog = state.catalog;
    if (_placed != null) {
      return _Placed(
        number: _placed!,
        payment: _payment,
        catalog: catalog,
        onDone: () => setState(() => _placed = null),
        onBrowse: widget.onBrowse,
      );
    }
    if (state.bag.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.shopping_bag_outlined,
              size: 56,
              color: AppColors.rose,
            ),
            const SizedBox(height: 12),
            const Text(
              'Your bag is empty',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: widget.onBrowse,
              style: FilledButton.styleFrom(minimumSize: const Size(180, 46)),
              child: const Text('Start shopping'),
            ),
          ],
        ),
      );
    }
    if (_phone.text.isEmpty && state.customer != null) {
      _phone.text = state.customer!.phone;
    }
    if (_address.text.isEmpty && state.customer != null) {
      _address.text = state.customer!.address;
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'My bag',
          style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        for (final entry in state.bag.entries)
          _Line(state: state, id: entry.key, quantity: entry.value),
        const Divider(height: 24),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Total',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            Text(
              money(state.bagTotal),
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: AppColors.rose,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (state.customer == null) ...[
          const Text('Sign in to place your order.'),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: widget.onSignIn,
            child: const Text('Sign in or create account'),
          ),
        ] else
          Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Delivery',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                    labelText: 'Phone number we can call',
                  ),
                  validator: (v) => (v ?? '').trim().length < 6
                      ? 'Enter a phone number we can call.'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _address,
                  maxLines: 3,
                  maxLength: 300,
                  decoration: const InputDecoration(
                    labelText: 'Delivery address',
                  ),
                  validator: (v) => (v ?? '').trim().isEmpty
                      ? 'Enter your delivery address.'
                      : null,
                ),
                const SizedBox(height: 4),
                DropdownButtonFormField<String>(
                  initialValue:
                      catalog?.paymentMethods.contains(_payment) == true
                      ? _payment
                      : 'Cash on delivery',
                  decoration: const InputDecoration(
                    labelText: 'How do you want to pay?',
                  ),
                  items: [
                    for (final m
                        in catalog?.paymentMethods ?? ['Cash on delivery'])
                      DropdownMenuItem(value: m, child: Text(m)),
                  ],
                  onChanged: (v) =>
                      setState(() => _payment = v ?? 'Cash on delivery'),
                ),
                if (_payment == 'KHQR')
                  const Padding(
                    padding: EdgeInsets.only(top: 6),
                    child: Text(
                      'Your QR code appears after you place the order.',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                if (_error != null) ErrorText(_error!),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: _saving ? null : _place,
                  child: Text(
                    _saving
                        ? 'Placing order…'
                        : 'Place order · ${money(state.bagTotal)}',
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({required this.state, required this.id, required this.quantity});
  final AppState state;
  final int id;
  final int quantity;

  @override
  Widget build(BuildContext context) {
    final v = state.variantById(id);
    if (v == null) return const SizedBox.shrink();
    final detail = [v.color, v.size].where((s) => s.isNotEmpty).join(' · ');
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: SizedBox(
              width: 64,
              height: 64,
              child: ShopImage(v.imageUrl),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  v.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                if (detail.isNotEmpty)
                  Text(detail, style: const TextStyle(fontSize: 12)),
                Text(
                  money(v.price),
                  style: const TextStyle(
                    color: AppColors.rose,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: 'Fewer',
            icon: Icon(
              quantity == 1
                  ? Icons.delete_outline
                  : Icons.remove_circle_outline,
            ),
            onPressed: () => state.setQuantity(id, quantity - 1),
          ),
          Text(
            '$quantity',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          IconButton(
            tooltip: 'More',
            icon: const Icon(Icons.add_circle_outline),
            onPressed: quantity >= AppState.maxPerProduct
                ? null
                : () => state.setQuantity(id, quantity + 1),
          ),
        ],
      ),
    );
  }
}

class _Placed extends StatelessWidget {
  const _Placed({
    required this.number,
    required this.payment,
    required this.catalog,
    required this.onDone,
    required this.onBrowse,
  });
  final String number;
  final String payment;
  final Catalog? catalog;
  final VoidCallback onDone;
  final VoidCallback onBrowse;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Icon(Icons.check_circle, size: 64, color: AppColors.rose),
        const SizedBox(height: 12),
        const Text(
          'Thank you!',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        Text('Your order $number is received.', textAlign: TextAlign.center),
        if (payment == 'KHQR' && catalog?.khqrUrl != null) ...[
          const SizedBox(height: 16),
          const Text(
            'Scan to pay with your bank app:',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 280,
            child: ShopImage(catalog!.khqrUrl, fit: BoxFit.contain),
          ),
        ] else
          const Padding(
            padding: EdgeInsets.only(top: 12),
            child: Text(
              'Pay when it arrives. We will call you to arrange delivery.',
              textAlign: TextAlign.center,
            ),
          ),
        const SizedBox(height: 24),
        FilledButton(
          onPressed: () {
            onDone();
            onBrowse();
          },
          child: const Text('Keep shopping'),
        ),
      ],
    );
  }
}
