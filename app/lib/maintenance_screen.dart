import 'package:material_ui/material_ui.dart';

import 'payment_widgets.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

/// Shown instead of the shop while the owner has maintenance mode on, like the website's "back soon" page.
class MaintenanceScreen extends StatelessWidget {
  const MaintenanceScreen({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) {
    final catalog = state.catalog!;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Text(
                  catalog.businessName,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 26,
                    fontWeight: FontWeight.w800,
                    color: AppColors.plum,
                  ),
                ),
                const SizedBox(height: 12),
                Text(catalog.maintenance ?? '', textAlign: TextAlign.center),
                if (catalog.phone.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text('Phone: ${catalog.phone}'),
                ],
                if (catalog.chat.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  ChatLinks(catalog.chat),
                ],
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: state.loadingCatalog ? null : state.loadCatalog,
                  child: const Text('Try again'),
                ),
                const PolicyLinks(),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
