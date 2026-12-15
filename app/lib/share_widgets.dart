import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

/// "Share" in the top bar of a product. A friend who opens the link lands on this product in the shop.
/// The customer can copy the link, or open the phone's own share sheet (Messages, Telegram, WhatsApp…).
class ShareButton extends StatelessWidget {
  const ShareButton({
    super.key,
    required this.title,
    required this.link,
    this.onShare,
  });
  final String title;
  final String link;

  /// Replaces the phone's share sheet. Only tests set this.
  final Future<void> Function(String text)? onShare;

  Future<void> _copy(ScaffoldMessengerState messenger) async {
    await Clipboard.setData(ClipboardData(text: link));
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(const SnackBar(content: Text('Link copied')));
  }

  Future<void> _share(ScaffoldMessengerState messenger, Rect? origin) async {
    final text = 'Look at $title: $link';
    if (onShare != null) return onShare!(text);
    try {
      await SharePlus.instance.share(
        ShareParams(text: text, sharePositionOrigin: origin),
      );
    } catch (_) {
      // No share sheet on this device: copy the link instead, so the button never does nothing.
      await _copy(messenger);
    }
  }

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: 'Share this product',
      icon: const Icon(Icons.ios_share),
      onPressed: () {
        // iPad needs to know where the share sheet should point.
        final messenger = ScaffoldMessenger.of(context);
        final box = context.findRenderObject() as RenderBox?;
        final origin = box == null
            ? null
            : box.localToGlobal(Offset.zero) & box.size;
        showModalBottomSheet<void>(
          context: context,
          builder: (sheet) => SafeArea(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ListTile(
                  leading: const Icon(Icons.link),
                  title: const Text('Copy link'),
                  onTap: () {
                    Navigator.of(sheet).pop();
                    _copy(messenger);
                  },
                ),
                ListTile(
                  leading: const Icon(Icons.share_outlined),
                  title: const Text('Share with a friend…'),
                  onTap: () {
                    Navigator.of(sheet).pop();
                    _share(messenger, origin);
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
