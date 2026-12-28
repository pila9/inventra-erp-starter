import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'models.dart';
import 'share_widgets.dart';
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

  /// Go to the bag to check out.
  void _buy() {
    // The snackbar can outlive this screen; then there is nothing to close.
    if (mounted) {
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
      Navigator.of(context).popUntil((route) => route.isFirst);
    }
    widget.state.showBag();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final chosen = _chosen;
    final related = (widget.state.catalog?.items ?? <ShopItem>[])
        .where((other) => other.section == item.section && other.id != item.id)
        .take(4)
        .toList();
    return Scaffold(
      appBar: AppBar(
        title: Text(item.name, overflow: TextOverflow.ellipsis),
        actions: [
          ShareButton(
            title: item.name,
            link: productLink(chosen?.id ?? item.id),
          ),
        ],
      ),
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
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          icon: const Icon(Icons.add_shopping_cart),
                          label: const Text('Add to bag'),
                          onPressed: () {
                            widget.state.addToBag(chosen);
                            ScaffoldMessenger.of(context)
                              ..hideCurrentSnackBar()
                              ..showSnackBar(
                                SnackBar(
                                  content: const Text('Added to your bag'),
                                  action: SnackBarAction(
                                    label: 'Buy now',
                                    onPressed: _buy,
                                  ),
                                ),
                              );
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: FilledButton.icon(
                          icon: const Icon(Icons.bolt),
                          label: const Text('Buy now'),
                          onPressed: () {
                            // Already in the bag from "Add to bag"? Do not add it twice.
                            if ((widget.state.bag[chosen.id] ?? 0) == 0) {
                              widget.state.addToBag(chosen);
                            }
                            _buy();
                          },
                        ),
                      ),
                    ],
                  ),
                if ((chosen?.sku ?? '').isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text(
                    'Product code: ${chosen!.sku}',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ],
            ),
          ),
          if (related.isNotEmpty) ...[
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Text(
                'You may also like',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
              ),
            ),
            ProductGrid(
              items: related,
              shrinkWrap: true,
              onOpen: (other) => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) =>
                      ProductScreen(state: widget.state, item: other),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
