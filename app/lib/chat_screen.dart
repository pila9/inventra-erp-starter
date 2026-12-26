import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'api.dart';
import 'models.dart';
import 'payment_widgets.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

const _quickQuestions = {
  'Delivery': 'How long is delivery?',
  'Payment': 'How can I pay?',
  'Top products': 'What are your top products?',
  'Promo code': 'How do I use a promo code?',
  'Refund': 'I want a refund',
};

const _greeting =
    'Hello! Ask me about delivery, payment, promo codes or your order. '
    'Please do not type payment details here.';
const _noAnswer =
    'I am not sure about that one. Please leave your details and our team will reply.';

/// A chat with the shop's helper, like the website's chat bubble. Answers come from the shop's own answers and the AI.
/// When nothing can answer, the customer can leave a name and a phone or Telegram, which becomes a Support ticket.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.state});
  final AppState state;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _lines = <ChatLine>[];
  final _input = TextEditingController();
  final _scroll = ScrollController();
  late final _name = TextEditingController(
    text: widget.state.customer?.name ?? '',
  );
  late final _phone = TextEditingController(
    text: widget.state.customer?.phone ?? '',
  );
  final _telegram = TextEditingController();
  bool _busy = false;
  bool _askTeam = false;
  bool _sent = false;
  bool _sending = false;
  String? _error;
  String? _teamError;

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    _name.dispose();
    _phone.dispose();
    _telegram.dispose();
    super.dispose();
  }

  void _scrollDown() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (_scroll.hasClients) {
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
      );
    }
  });

  Future<void> _ask(String text) async {
    final question = text.trim();
    if (question.isEmpty || _busy) return;
    final before = List<ChatLine>.of(_lines);
    setState(() {
      _lines.add(ChatLine(fromCustomer: true, text: question));
      _input.clear();
      _busy = true;
      _error = null;
    });
    _scrollDown();
    try {
      final result = await widget.state.api.chat(question, before);
      if (!mounted) return;
      setState(() {
        _lines.add(
          ChatLine(
            fromCustomer: false,
            text: result.reply ?? _noAnswer,
            products: result.products,
            offers: result.offers,
          ),
        );
        if (result.handoff) _askTeam = true;
      });
    } on ApiError catch (error) {
      if (mounted) setState(() => _error = error.message);
    }
    if (mounted) setState(() => _busy = false);
    _scrollDown();
  }

  /// The chat as plain text, so the team sees what the customer asked.
  String _transcript() {
    final text = _lines
        .map((l) => '${l.fromCustomer ? 'Customer' : 'Helper'}: ${l.text}')
        .join('\n');
    return text.length > 3800 ? text.substring(text.length - 3800) : text;
  }

  Future<void> _sendToTeam() async {
    if (_name.text.trim().isEmpty ||
        (_phone.text.trim().isEmpty && _telegram.text.trim().isEmpty)) {
      setState(
        () => _teamError = 'Add your name and a phone number or Telegram.',
      );
      return;
    }
    setState(() {
      _sending = true;
      _teamError = null;
    });
    try {
      await widget.state.api.sendMessage(
        name: _name.text.trim(),
        phone: _phone.text.trim(),
        telegram: _telegram.text.trim(),
        subject: 'App chat',
        message: _transcript(),
      );
      _sent = true;
      _askTeam = false;
    } on ApiError catch (error) {
      _teamError = error.message;
    }
    if (mounted) setState(() => _sending = false);
    _scrollDown();
  }

  Widget _bubble(String text, {required bool mine}) => Align(
    alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
    child: Container(
      constraints: BoxConstraints(
        maxWidth: MediaQuery.of(context).size.width * 0.8,
      ),
      margin: const EdgeInsets.symmetric(vertical: 4),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: mine ? AppColors.rose : AppColors.blush,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        text,
        style: TextStyle(color: mine ? Colors.white : AppColors.plum),
      ),
    ),
  );

  Widget _productLink(ChatProduct product) => _linkCard(
    '${product.name}  \$${product.price.toStringAsFixed(2)}',
    productLink(product.id),
  );

  /// Opens a page of the shop website.
  Widget _linkCard(String title, String address) => Card(
    margin: const EdgeInsets.symmetric(vertical: 2),
    child: ListTile(
      dense: true,
      title: Text(title),
      subtitle: Text(
        address,
        style: const TextStyle(decoration: TextDecoration.underline),
      ),
      trailing: const Icon(Icons.open_in_new, size: 18),
      onTap: () =>
          launchUrl(Uri.parse(address), mode: LaunchMode.externalApplication),
    ),
  );

  Widget _teamForm() => Card(
    margin: const EdgeInsets.symmetric(vertical: 8),
    child: Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Leave your details and our team will reply to you.'),
          TextField(
            controller: _name,
            maxLength: 120,
            decoration: const InputDecoration(labelText: 'Your name'),
          ),
          TextField(
            controller: _phone,
            keyboardType: TextInputType.phone,
            maxLength: 30,
            decoration: const InputDecoration(labelText: 'Phone number'),
          ),
          TextField(
            controller: _telegram,
            maxLength: 60,
            decoration: const InputDecoration(
              labelText: 'or Telegram name',
              hintText: '@yourname',
            ),
          ),
          if (_teamError != null) ErrorText(_teamError!),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: _sending ? null : _sendToTeam,
              child: Text(_sending ? 'Sending…' : 'Ask the team'),
            ),
          ),
        ],
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final chat = widget.state.catalog?.chat ?? const <String, String>{};
    return Scaffold(
      appBar: AppBar(title: const Text('Chat with us')),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              controller: _scroll,
              padding: const EdgeInsets.all(12),
              children: [
                _bubble(_greeting, mine: false),
                if (_lines.isEmpty)
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final entry in _quickQuestions.entries)
                        ActionChip(
                          label: Text(entry.key),
                          onPressed: () => _ask(entry.value),
                        ),
                    ],
                  ),
                for (final line in _lines) ...[
                  _bubble(line.text, mine: line.fromCustomer),
                  for (final product in line.products) _productLink(product),
                  for (final offer in line.offers)
                    _linkCard(offer.title, '$siteUrl/shop#${offer.path}'),
                ],
                if (_busy) _bubble('Typing…', mine: false),
                if (_error != null) ErrorText(_error!),
                if (_askTeam && !_sent) _teamForm(),
                if (_sent)
                  _bubble(
                    'Thank you! We got your message and will reply soon.',
                    mine: false,
                  ),
                if ((_askTeam || _sent) && chat.isNotEmpty) ChatLinks(chat),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _input,
                      maxLength: 500,
                      textInputAction: TextInputAction.send,
                      onSubmitted: _ask,
                      decoration: const InputDecoration(
                        hintText: 'Type your question',
                        counterText: '',
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    tooltip: 'Send',
                    onPressed: _busy ? null : () => _ask(_input.text),
                    icon: const Icon(Icons.send),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
