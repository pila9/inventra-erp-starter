import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'models.dart';
import 'payment_widgets.dart';
import 'state.dart';
import 'widgets.dart';

/// Chat links and a message form, like the website's Contact page.
class ContactScreen extends StatefulWidget {
  const ContactScreen({super.key, required this.state});
  final AppState state;

  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  final _formKey = GlobalKey<FormState>();
  late final _name = TextEditingController(
    text: widget.state.customer?.name ?? '',
  );
  late final _phone = TextEditingController(
    text: widget.state.customer?.phone ?? '',
  );
  final _telegram = TextEditingController();
  late final _email = TextEditingController(
    text: widget.state.customer?.email ?? '',
  );
  final _message = TextEditingController();
  bool _saving = false;
  bool _sent = false;
  String _answered = '';
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _telegram.dispose();
    _email.dispose();
    _message.dispose();
    super.dispose();
  }

  String? _required(String? v) =>
      (v ?? '').trim().isEmpty ? 'This is needed.' : null;

  /// What we will answer on, for the thank-you line.
  String _answerWhere() {
    final ways = [
      if (_telegram.text.trim().isNotEmpty) 'Telegram',
      if (_phone.text.trim().isNotEmpty) 'phone',
      if (_email.text.trim().isNotEmpty) 'email',
    ];
    return ways.isEmpty ? ' soon' : ' on ${ways.join(' or ')}';
  }

  Future<void> _send() async {
    if (!_formKey.currentState!.validate()) return;
    if (_phone.text.trim().isEmpty &&
        _telegram.text.trim().isEmpty &&
        _email.text.trim().isEmpty) {
      setState(
        () => _error =
            'Add a phone number, Telegram or email so we can answer you.',
      );
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
      _sent = false;
    });
    try {
      await widget.state.api.sendMessage(
        name: _name.text.trim(),
        phone: _phone.text.trim(),
        telegram: _telegram.text.trim(),
        email: _email.text.trim(),
        message: _message.text.trim(),
      );
      _answered = _answerWhere();
      _message.clear();
      _sent = true;
    } on ApiError catch (error) {
      _error = error.message;
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final Catalog? catalog = widget.state.catalog;
    return Scaffold(
      appBar: AppBar(title: const Text('Need help?')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (catalog != null && catalog.chat.isNotEmpty) ...[
            const Text(
              'The fastest way is to chat with us. Tap a button and send us a message.',
            ),
            const SizedBox(height: 8),
            ChatLinks(catalog.chat),
            const SizedBox(height: 16),
            const Text('or leave your details and we will message you'),
          ],
          Form(
            key: _formKey,
            child: Column(
              children: [
                TextFormField(
                  controller: _name,
                  maxLength: 120,
                  decoration: const InputDecoration(labelText: 'Your name'),
                  validator: _required,
                ),
                const SizedBox(height: 8),
                const Align(
                  alignment: Alignment.centerLeft,
                  child: Text('How can we reach you? Fill in any one.'),
                ),
                TextFormField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  maxLength: 30,
                  decoration: const InputDecoration(labelText: 'Phone number'),
                ),
                TextFormField(
                  controller: _telegram,
                  maxLength: 60,
                  decoration: const InputDecoration(
                    labelText: 'Telegram name',
                    hintText: '@yourname',
                  ),
                ),
                TextFormField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                    labelText: 'Email (if you like)',
                  ),
                ),
                TextFormField(
                  controller: _message,
                  maxLines: 5,
                  maxLength: 4000,
                  decoration: const InputDecoration(
                    labelText: 'How can we help?',
                  ),
                  validator: _required,
                ),
              ],
            ),
          ),
          if (_error != null) ErrorText(_error!),
          if (_sent)
            Text('Thank you! We got your message and will answer$_answered.'),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: _saving ? null : _send,
            child: Text(_saving ? 'Sending…' : 'Send message'),
          ),
        ],
      ),
    );
  }
}
