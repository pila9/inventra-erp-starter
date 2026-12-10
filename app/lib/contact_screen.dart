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
  late final _email = TextEditingController(
    text: widget.state.customer?.email ?? '',
  );
  final _subject = TextEditingController();
  final _message = TextEditingController();
  bool _saving = false;
  bool _sent = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _subject.dispose();
    _message.dispose();
    super.dispose();
  }

  String? _required(String? v) =>
      (v ?? '').trim().isEmpty ? 'This is needed.' : null;

  Future<void> _send() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
      _sent = false;
    });
    try {
      await widget.state.api.sendMessage(
        name: _name.text.trim(),
        email: _email.text.trim(),
        subject: _subject.text.trim(),
        message: _message.text.trim(),
      );
      _subject.clear();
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
      appBar: AppBar(title: Text('Contact ${catalog?.businessName ?? 'us'}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (catalog != null && catalog.chat.isNotEmpty) ...[
            const Text('Chat with us for a quick reply:'),
            const SizedBox(height: 8),
            ChatLinks(catalog.chat),
            const SizedBox(height: 16),
            const Text('or send a message'),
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
                TextFormField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Email'),
                  validator: (v) => (v ?? '').contains('@')
                      ? null
                      : 'Enter your email so we can reply.',
                ),
                TextFormField(
                  controller: _subject,
                  maxLength: 160,
                  decoration: const InputDecoration(labelText: 'Subject'),
                  validator: _required,
                ),
                TextFormField(
                  controller: _message,
                  maxLines: 5,
                  maxLength: 4000,
                  decoration: const InputDecoration(labelText: 'Message'),
                  validator: _required,
                ),
              ],
            ),
          ),
          if (_error != null) ErrorText(_error!),
          if (_sent) const Text('Message sent. We will reply by email.'),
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
