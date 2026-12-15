import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'models.dart';
import 'payment_widgets.dart';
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
  final _notes = TextEditingController();
  PlacedOrder? _placed; // after checkout

  @override
  void dispose() {
    _phone.dispose();
    _address.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _place() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final placed = await widget.state.placeOrder(
        phone: _phone.text.trim(),
        address: _address.text.trim(),
        payment: _payment,
        notes: _notes.text.trim(),
      );
      _notes.clear();
      setState(() => _placed = placed);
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
        order: _placed!,
        state: state,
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
        if (state.customer != null) PromoBox(state: state),
        if (state.promoIsCurrent) ...[
          _SummaryRow('Subtotal', money(state.promo!.subtotal)),
          _SummaryRow(
            'Discount (${state.promo!.code})',
            '-${money(state.promo!.discount)}',
          ),
          const SizedBox(height: 4),
        ],
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Total',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            Text(
              state.promo != null && !state.promoIsCurrent
                  ? '…'
                  : money(state.bagPayable),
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
                      DropdownMenuItem(
                        value: m,
                        child: Text(Catalog.paymentLabel(m)),
                      ),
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
                if (catalog?.banks.any((a) => a.bank == _payment) == true)
                  const Padding(
                    padding: EdgeInsets.only(top: 6),
                    child: Text(
                      'The account number appears after you place the order.',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _notes,
                  maxLines: 2,
                  maxLength: 400,
                  decoration: const InputDecoration(
                    labelText: 'Note (optional)',
                  ),
                ),
                if (_error != null) ErrorText(_error!),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: _saving ? null : _place,
                  child: Text(
                    _saving
                        ? 'Placing order…'
                        : 'Place order · ${money(state.bagPayable)}',
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _SummaryRow extends StatelessWidget {
  const _SummaryRow(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 2),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [Text(label), Text(value)],
    ),
  );
}

/// Where the customer types a promo code. The server checks it and says how much it takes off.
class PromoBox extends StatefulWidget {
  const PromoBox({super.key, required this.state});
  final AppState state;

  @override
  State<PromoBox> createState() => _PromoBoxState();
}

class _PromoBoxState extends State<PromoBox> {
  final _code = TextEditingController();

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _apply() async {
    if (_code.text.trim().isEmpty || widget.state.checkingPromo) return;
    if (await widget.state.applyPromo(_code.text)) _code.clear();
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    final promo = state.promo;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.blush),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (promo != null)
            Row(
              children: [
                const Icon(
                  Icons.local_offer_outlined,
                  size: 18,
                  color: AppColors.rose,
                ),
                const SizedBox(width: 8),
                Expanded(child: Text('Promo code ${promo.code} applied')),
                TextButton(
                  onPressed: state.removePromo,
                  child: const Text('Remove'),
                ),
              ],
            )
          else
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _code,
                    textCapitalization: TextCapitalization.characters,
                    maxLength: 30,
                    decoration: const InputDecoration(
                      labelText: 'Promo code',
                      counterText: '',
                    ),
                    onSubmitted: (_) => _apply(),
                  ),
                ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: state.checkingPromo ? null : _apply,
                  child: Text(state.checkingPromo ? 'Checking…' : 'Apply'),
                ),
              ],
            ),
          if (state.promoError != null) ErrorText(state.promoError!),
        ],
      ),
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
    required this.order,
    required this.state,
    required this.onDone,
    required this.onBrowse,
  });
  final PlacedOrder order;
  final AppState state;
  final VoidCallback onDone;
  final VoidCallback onBrowse;

  @override
  Widget build(BuildContext context) {
    final catalog = state.catalog;
    final account = catalog?.banks
        .where((a) => a.bank == order.payment)
        .firstOrNull;
    final paysByBank = account != null || order.payment == 'KHQR';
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
        Text(
          'Your order ${order.number} is received, for ${money(order.total)}.',
          textAlign: TextAlign.center,
        ),
        if (order.discountCode.isNotEmpty)
          Text(
            'Promo code ${order.discountCode} saved you ${money(order.discountAmount)}.',
            textAlign: TextAlign.center,
          ),
        const SizedBox(height: 16),
        if (order.payment == 'KHQR' && catalog?.khqrUrl != null)
          KhqrBox(
            catalog: catalog!,
            amount: order.total,
            orderNumber: order.number,
          ),
        if (account != null)
          BankBox(
            account: account,
            amount: order.total,
            orderNumber: order.number,
          ),
        if (order.payment == 'ABA PayWay')
          PaywayBox(api: state.api, orderId: order.id),
        if (paysByBank)
          const Padding(
            padding: EdgeInsets.only(top: 12),
            child: Text(
              'After you pay, open Account, then My orders, and enter the transaction number.',
              textAlign: TextAlign.center,
            ),
          )
        else if (order.payment == 'Cash on delivery')
          const Text(
            'Pay when it arrives. We will call you to arrange delivery.',
            textAlign: TextAlign.center,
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
