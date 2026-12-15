import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'models.dart';
import 'contact_screen.dart';
import 'payment_widgets.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => state.customer == null
      ? SignInForm(state: state)
      : Profile(state: state, customer: state.customer!);
}

class SignInForm extends StatefulWidget {
  const SignInForm({super.key, required this.state});
  final AppState state;

  @override
  State<SignInForm> createState() => _SignInFormState();
}

class _SignInFormState extends State<SignInForm> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _login = TextEditingController();
  final _password = TextEditingController();
  bool _creating = false;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _login.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _social(String provider) async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.state.signInWith(provider);
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      if (_creating) {
        await widget.state.register(
          _name.text.trim(),
          _login.text.trim(),
          _password.text,
        );
      } else {
        await widget.state.signIn(_login.text.trim(), _password.text);
      }
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          _creating ? 'Create account' : 'Sign in',
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 4),
        const Text('Use your phone number or email.'),
        const SizedBox(height: 16),
        Form(
          key: _formKey,
          child: Column(
            children: [
              if (_creating) ...[
                TextFormField(
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  autofillHints: const [AutofillHints.name],
                  decoration: const InputDecoration(labelText: 'Your name'),
                  validator: (v) => (v ?? '').trim().isEmpty
                      ? 'Your name is required.'
                      : null,
                ),
                const SizedBox(height: 12),
              ],
              TextFormField(
                controller: _login,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.username],
                decoration: const InputDecoration(
                  labelText: 'Phone number or email',
                ),
                validator: (v) => (v ?? '').trim().isEmpty
                    ? 'Enter your phone number or email.'
                    : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _password,
                obscureText: true,
                autofillHints: [
                  _creating
                      ? AutofillHints.newPassword
                      : AutofillHints.password,
                ],
                decoration: InputDecoration(
                  labelText: _creating
                      ? 'Password (8 or more characters)'
                      : 'Password',
                ),
                validator: (v) => _creating && (v ?? '').length < 8
                    ? 'Use 8 or more characters.'
                    : ((v ?? '').isEmpty ? 'Enter your password.' : null),
              ),
            ],
          ),
        ),
        if (_error != null) ErrorText(_error!),
        const SizedBox(height: 12),
        FilledButton(
          onPressed: _saving ? null : _submit,
          child: Text(
            _saving
                ? 'Please wait…'
                : (_creating ? 'Create account' : 'Sign in'),
          ),
        ),
        if (widget.state.catalog?.google == true ||
            widget.state.catalog?.facebook == true) ...[
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Row(
              children: [
                Expanded(child: Divider()),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 12),
                  child: Text('or'),
                ),
                Expanded(child: Divider()),
              ],
            ),
          ),
          if (widget.state.catalog?.google == true)
            OutlinedButton.icon(
              onPressed: _saving ? null : () => _social('google'),
              icon: const Icon(Icons.g_mobiledata, size: 30),
              label: const Text('Continue with Google'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
              ),
            ),
          if (widget.state.catalog?.facebook == true) ...[
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: _saving ? null : () => _social('facebook'),
              icon: const Icon(Icons.facebook, size: 24),
              label: const Text('Continue with Facebook'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
              ),
            ),
          ],
        ],
        TextButton(
          onPressed: () => setState(() {
            _creating = !_creating;
            _error = null;
          }),
          child: Text(
            _creating
                ? 'I already have an account'
                : 'New here? Create an account',
          ),
        ),
      ],
    );
  }
}

class Profile extends StatefulWidget {
  const Profile({super.key, required this.state, required this.customer});
  final AppState state;
  final Customer customer;

  @override
  State<Profile> createState() => _ProfileState();
}

class _ProfileState extends State<Profile> {
  late final _name = TextEditingController(text: widget.customer.name);
  late final _phone = TextEditingController(text: widget.customer.phone);
  late final _address = TextEditingController(text: widget.customer.address);
  late Future<List<Order>> _orders = widget.state.api.orders();
  bool _saving = false;
  String? _message;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _address.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _message = null;
    });
    try {
      await widget.state.saveProfile(
        _name.text.trim(),
        _phone.text.trim(),
        _address.text.trim(),
      );
      _message = 'Saved.';
    } on ApiError catch (error) {
      _message = error.message;
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.customer;
    return DefaultTabController(
      length: 2,
      child: Column(
        children: [
          ListTile(
            title: Text(
              c.name,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
            ),
            subtitle: Text(c.email.isNotEmpty ? c.email : (c.loginPhone ?? '')),
            trailing: TextButton(
              onPressed: widget.state.signOut,
              child: const Text('Sign out'),
            ),
          ),
          const TabBar(
            tabs: [
              Tab(text: 'My orders'),
              Tab(text: 'My details'),
            ],
          ),
          Expanded(
            child: TabBarView(
              children: [
                RefreshIndicator(
                  onRefresh: () async {
                    setState(() => _orders = widget.state.api.orders());
                    await _orders;
                  },
                  child: FutureBuilder<List<Order>>(
                    future: _orders,
                    builder: (context, snapshot) {
                      if (snapshot.connectionState != ConnectionState.done) {
                        return const Center(
                          child: CircularProgressIndicator(
                            color: AppColors.rose,
                          ),
                        );
                      }
                      if (snapshot.hasError) {
                        return ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(24),
                              child: ErrorText('${snapshot.error}'),
                            ),
                          ],
                        );
                      }
                      final orders = snapshot.data!;
                      if (orders.isEmpty) {
                        return ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          children: const [
                            Padding(
                              padding: EdgeInsets.all(32),
                              child: Center(child: Text('No orders yet.')),
                            ),
                          ],
                        );
                      }
                      return ListView(
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: const EdgeInsets.all(16),
                        children: [
                          for (final o in orders)
                            _OrderCard(
                              order: o,
                              state: widget.state,
                              onChanged: () async {
                                setState(
                                  () => _orders = widget.state.api.orders(),
                                );
                                await _orders;
                              },
                            ),
                        ],
                      );
                    },
                  ),
                ),
                ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    TextField(
                      controller: _name,
                      decoration: const InputDecoration(labelText: 'Name'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _phone,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(labelText: 'Phone'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _address,
                      maxLines: 3,
                      decoration: const InputDecoration(
                        labelText: 'Delivery address',
                      ),
                    ),
                    if (_message != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Text(_message!),
                      ),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: _saving ? null : _save,
                      child: Text(_saving ? 'Saving…' : 'Save details'),
                    ),
                    if (c.social == null) ...[
                      const Divider(height: 40),
                      ChangePasswordForm(api: widget.state.api),
                    ],
                    const Divider(height: 40),
                    OutlinedButton(
                      onPressed: () => Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => ContactScreen(state: widget.state),
                        ),
                      ),
                      child: const Text('Contact us'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _OrderCard extends StatelessWidget {
  const _OrderCard({
    required this.order,
    required this.state,
    required this.onChanged,
  });
  final Order order;
  final AppState state;
  final Future<void> Function() onChanged;

  Widget _alert(String title, String body, {bool chat = false}) => Container(
    width: double.infinity,
    margin: const EdgeInsets.only(top: 8),
    padding: const EdgeInsets.all(10),
    decoration: BoxDecoration(
      color: const Color(0xFFFFF4D6),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        if (body.isNotEmpty) Text(body),
        if (chat && (state.catalog?.chat.isNotEmpty ?? false))
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: ChatLinks(state.catalog!.chat),
          ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final d = order.createdAt;
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  order.number,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                Chip(
                  label: Text(order.statusText),
                  visualDensity: VisualDensity.compact,
                  backgroundColor: AppColors.blush,
                ),
              ],
            ),
            Text(
              '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')} · ${order.payMethod}${order.paid ? ' · Paid' : ''}',
              style: const TextStyle(fontSize: 12),
            ),
            const SizedBox(height: 8),
            for (final l in order.lines)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 2),
                child: Row(
                  children: [
                    Expanded(child: Text('${l.quantity} × ${l.name}')),
                    Text(money(l.unitPrice * l.quantity)),
                  ],
                ),
              ),
            const Divider(),
            if (order.discountCode.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Promo code ${order.discountCode}'),
                    Text('-${money(order.discountAmount)}'),
                  ],
                ),
              ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Total',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                Text(
                  money(order.total),
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    color: AppColors.rose,
                  ),
                ),
              ],
            ),
            if (order.paid && order.refund == null)
              const Align(
                alignment: Alignment.centerLeft,
                child: Chip(
                  label: Text('Payment received'),
                  visualDensity: VisualDensity.compact,
                ),
              ),
            if (order.paymentIssue.isNotEmpty)
              _alert(
                'There is a problem with your payment',
                '${order.paymentIssue}\nTell us your order number, ${order.number}.',
                chat: true,
              ),
            if (order.refund != null)
              _alert(
                'We refunded ${money(order.refund!.amount)}',
                order.refund!.note,
              ),
            if (order.refundRequest.isNotEmpty &&
                order.refund == null &&
                order.refundReply.isEmpty)
              _alert(
                'We got your refund request',
                '${order.refundRequest}\nWe will check it and contact you.',
                chat: true,
              ),
            if (order.refundReply.isNotEmpty && order.refund == null)
              _alert(
                'We could not give a refund',
                order.refundReply,
                chat: true,
              ),
            if (order.paymentRef.isNotEmpty &&
                !order.paid &&
                order.refund == null &&
                order.paymentIssue.isEmpty)
              _alert(
                'We are checking your payment',
                'Transaction number: ${order.paymentRef}',
              ),
            if (order.canSendPaymentRef && state.catalog != null)
              ExpansionTile(
                key: ValueKey('${order.paymentRef}|${order.paymentIssue}'),
                initiallyExpanded: order.paymentRef.isEmpty,
                tilePadding: EdgeInsets.zero,
                title: Text(
                  order.paymentRef.isNotEmpty
                      ? 'Payment details'
                      : 'How to pay',
                ),
                children: [
                  if (order.payMethod == 'KHQR' && state.catalog!.hasKhqr)
                    KhqrBox(
                      catalog: state.catalog!,
                      amount: order.total,
                      orderNumber: order.number,
                    ),
                  for (final account in state.catalog!.banks.where(
                    (b) => b.bank == order.payMethod,
                  ))
                    BankBox(
                      account: account,
                      amount: order.total,
                      orderNumber: order.number,
                    ),
                  PaymentSentForm(
                    api: state.api,
                    orderId: order.id,
                    sent: order.paymentRef.isNotEmpty,
                    onSent: onChanged,
                  ),
                ],
              ),
            if (order.canPayWithPayway)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: PaywayBox(
                  api: state.api,
                  orderId: order.id,
                  onPaid: onChanged,
                ),
              ),
            if (order.canRequestRefund)
              RefundForm(api: state.api, orderId: order.id, onSent: onChanged),
          ],
        ),
      ),
    );
  }
}

class ChangePasswordForm extends StatefulWidget {
  const ChangePasswordForm({super.key, required this.api});
  final ShopApi api;

  @override
  State<ChangePasswordForm> createState() => _ChangePasswordFormState();
}

class _ChangePasswordFormState extends State<ChangePasswordForm> {
  final _current = TextEditingController();
  final _next = TextEditingController();
  bool _saving = false;
  String? _message;
  bool _failed = false;

  @override
  void dispose() {
    _current.dispose();
    _next.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _message = null;
    });
    try {
      await widget.api.changePassword(_current.text, _next.text);
      _current.clear();
      _next.clear();
      _failed = false;
      _message = 'Password changed.';
    } on ApiError catch (error) {
      _failed = true;
      _message = error.message;
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const Text(
        'Change password',
        style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
      ),
      TextField(
        controller: _current,
        obscureText: true,
        decoration: const InputDecoration(labelText: 'Current password'),
      ),
      TextField(
        controller: _next,
        obscureText: true,
        decoration: const InputDecoration(labelText: 'New password'),
      ),
      if (_message != null) _failed ? ErrorText(_message!) : Text(_message!),
      const SizedBox(height: 8),
      FilledButton(
        onPressed: _saving ? null : _save,
        child: Text(_saving ? 'Saving…' : 'Change password'),
      ),
    ],
  );
}
