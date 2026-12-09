import 'package:material_ui/material_ui.dart';

import 'models.dart';
import 'state.dart';
import 'theme.dart';
import 'widgets.dart';

class ProductScreen extends StatefulWidget {
  const ProductScreen({super.key, required this.state, required this.item});
  final AppState state;
  final ShopItem item;

  @override
  State<ProductScreen> createState() => _ProductScreenState();
}

class _ProductScreenState extends State<ProductScreen> {
  late String _color = widget.item.first.color;
  late String _size = widget.item.first.size;

  /// The product that matches the chosen color and size, if one exists.
  Variant? get _chosen {
    for (final v in widget.item.variants) {
      if (v.color == _color && v.size == _size) return v;
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final chosen = _chosen;
    return Scaffold(
      appBar: AppBar(title: Text(item.name, overflow: TextOverflow.ellipsis)),
      body: ListView(
        children: [
          AspectRatio(
            aspectRatio: 1,
            child: ShopImage(chosen?.imageUrl ?? item.imageUrl),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  money(chosen?.price ?? item.price),
                  style: const TextStyle(
                    fontSize: 20,
                    color: AppColors.rose,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                if (item.colors.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  const Text(
                    'Color',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final color in item.colors)
                        ChoiceChip(
                          label: Text(color),
                          selected: _color == color,
                          onSelected: (_) => setState(() => _color = color),
                        ),
                    ],
                  ),
                ],
                if (item.sizes.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  const Text(
                    'Size',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final size in item.sizes)
                        ChoiceChip(
                          label: Text(size),
                          selected: _size == size,
                          onSelected: (_) => setState(() => _size = size),
                        ),
                    ],
                  ),
                ],
                if (item.description.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text(item.description),
                ],
                const SizedBox(height: 24),
                if (chosen == null)
                  const Text(
                    'This combination is not available. Choose another color or size.',
                  )
                else if (!chosen.available)
                  const Text(
                    'Sold out.',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  )
                else
                  FilledButton.icon(
                    icon: const Icon(Icons.shopping_bag_outlined),
                    label: const Text('Add to bag'),
                    onPressed: () {
                      widget.state.addToBag(chosen);
                      ScaffoldMessenger.of(context)
                        ..hideCurrentSnackBar()
                        ..showSnackBar(
                          const SnackBar(content: Text('Added to your bag')),
                        );
                    },
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
