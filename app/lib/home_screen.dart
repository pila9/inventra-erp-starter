import 'package:material_ui/material_ui.dart';

import 'contact_screen.dart';
import 'product_screen.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.state, required this.onOpenShop});
  final AppState state;
  final void Function([String section]) onOpenShop;

  @override
  Widget build(BuildContext context) {
    final catalog = state.catalog;
    if (catalog == null) {
      return state.loadingCatalog
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.rose),
            )
          : Retry(
              message: state.catalogError ?? 'Could not load the shop.',
              onRetry: state.loadCatalog,
            );
    }
    final newest = ([
      ...catalog.items,
    ]..sort((a, b) => b.id.compareTo(a.id))).take(6).toList();
    return RefreshIndicator(
      onRefresh: state.loadCatalog,
      child: ListView(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: Text(
              catalog.businessName,
              style: const TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w800,
                color: AppColors.plum,
              ),
            ),
          ),
          if (catalog.slideUrls.isNotEmpty) _Slides(urls: catalog.slideUrls),
          const _Heading('Shop by section'),
          SizedBox(
            height: 44,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                for (final section in catalog.sections)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ActionChip(
                      label: Text(section),
                      onPressed: () => onOpenShop(section),
                    ),
                  ),
              ],
            ),
          ),
          const _Heading('New arrivals'),
          ProductGrid(
            items: newest,
            shrinkWrap: true,
            onOpen: (item) => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => ProductScreen(state: state, item: item),
              ),
            ),
          ),
          Center(
            child: TextButton(
              onPressed: () => onOpenShop(),
              child: const Text('See everything'),
            ),
          ),
          Center(
            child: TextButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => ContactScreen(state: state),
                ),
              ),
              child: const Text('Contact us'),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
    child: Text(
      text,
      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
    ),
  );
}

class _Slides extends StatelessWidget {
  const _Slides({required this.urls});
  final List<String> urls;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 180,
    child: PageView(
      controller: PageController(viewportFraction: 0.92),
      children: [
        for (final url in urls)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: ShopImage(url),
            ),
          ),
      ],
    ),
  );
}
