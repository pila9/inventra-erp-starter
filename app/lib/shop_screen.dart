import 'package:material_ui/material_ui.dart';

import 'product_screen.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

class ShopScreen extends StatefulWidget {
  const ShopScreen({super.key, required this.state, this.initialSection = ''});
  final AppState state;
  final String initialSection;

  @override
  State<ShopScreen> createState() => _ShopScreenState();
}

class _ShopScreenState extends State<ShopScreen> {
  late String _section = widget.initialSection;
  String _query = '';
  String _sort = 'new';

  @override
  Widget build(BuildContext context) {
    final catalog = widget.state.catalog;
    if (catalog == null) {
      return Retry(
        message: widget.state.catalogError ?? 'Loading…',
        onRetry: widget.state.loadCatalog,
      );
    }
    final needle = _query.trim().toLowerCase();
    final items =
        catalog.items
            .where((i) => _section.isEmpty || i.section == _section)
            .where(
              (i) =>
                  needle.isEmpty ||
                  '${i.name} ${i.section} ${i.description}'
                      .toLowerCase()
                      .contains(needle),
            )
            .toList()
          ..sort(
            (a, b) => switch (_sort) {
              'low' => a.price.compareTo(b.price),
              'high' => b.price.compareTo(a.price),
              _ => b.newest.compareTo(a.newest),
            },
          );
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: TextField(
            decoration: const InputDecoration(
              hintText: 'Search products',
              prefixIcon: Icon(Icons.search),
              isDense: true,
            ),
            onChanged: (value) => setState(() => _query = value),
          ),
        ),
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              for (final section in ['', ...catalog.sections])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(section.isEmpty ? 'All' : section),
                    selected: _section == section,
                    selectedColor: AppColors.blush,
                    onSelected: (_) => setState(() => _section = section),
                  ),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
          child: Row(
            children: [
              Text('${items.length} ${items.length == 1 ? 'item' : 'items'}'),
              const Spacer(),
              DropdownButton<String>(
                value: _sort,
                underline: const SizedBox(),
                items: const [
                  DropdownMenuItem(value: 'new', child: Text('Newest')),
                  DropdownMenuItem(
                    value: 'low',
                    child: Text('Price: low to high'),
                  ),
                  DropdownMenuItem(
                    value: 'high',
                    child: Text('Price: high to low'),
                  ),
                ],
                onChanged: (value) => setState(() => _sort = value!),
              ),
            ],
          ),
        ),
        Expanded(
          child: items.isEmpty
              ? const Center(child: Text('No products found.'))
              : RefreshIndicator(
                  onRefresh: widget.state.loadCatalog,
                  child: ProductGrid(
                    items: items,
                    onOpen: (item) => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) =>
                            ProductScreen(state: widget.state, item: item),
                      ),
                    ),
                  ),
                ),
        ),
      ],
    );
  }
}
