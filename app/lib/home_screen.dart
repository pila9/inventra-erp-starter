import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'contact_screen.dart';
import 'models.dart';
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
    ]..sort((a, b) => b.newest.compareTo(a.newest))).take(8).toList();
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
          if (catalog.slides.isNotEmpty)
            _Slides(slides: catalog.slides, onOpen: onOpenShop),
          const _Heading('Shop by category'),
          SizedBox(
            height: 132,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                for (final section in catalog.sections)
                  _CategoryTile(
                    name: section,
                    imageUrl: catalog.items
                        .where(
                          (i) => i.section == section && i.imageUrl != null,
                        )
                        .firstOrNull
                        ?.imageUrl,
                    onTap: () => onOpenShop(section),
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
          _Promise(
            Icons.local_shipping_outlined,
            'Delivery to you',
            'We call to arrange a time.',
          ),
          _Promise(
            Icons.payments_outlined,
            'Easy payment',
            catalog.hasKhqr
                ? 'KHQR, cash on delivery or bank transfer.'
                : 'Cash on delivery or bank transfer.',
          ),
          _Promise(
            Icons.support_agent,
            'Real support',
            'Ask us about size or skin type.',
          ),
          const PolicyLinks(),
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

class _Slides extends StatefulWidget {
  const _Slides({required this.slides, required this.onOpen});
  final List<Slide> slides;
  final void Function([String section]) onOpen;

  @override
  State<_Slides> createState() => _SlidesState();
}

class _SlidesState extends State<_Slides> {
  final _pages = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _restart();
  }

  /// Moves on every 5 seconds, and starts counting again after a swipe.
  void _restart() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) {
      // People who asked their phone for less motion swipe by hand.
      if (!_pages.hasClients || MediaQuery.disableAnimationsOf(context)) return;
      _pages.animateToPage(
        (_page + 1) % widget.slides.length,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    children: [
      SizedBox(
        height: 210,
        child: PageView(
          controller: _pages,
          onPageChanged: (page) {
            setState(() => _page = page);
            _restart();
          },
          children: [
            for (final slide in widget.slides)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: GestureDetector(
                    onTap: () => widget.onOpen(slide.section),
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        ShopImage(slide.imageUrl),
                        const DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.center,
                              end: Alignment.bottomCenter,
                              colors: [Colors.transparent, Colors.black87],
                            ),
                          ),
                        ),
                        Positioned(
                          left: 14,
                          right: 14,
                          bottom: 12,
                          child: DefaultTextStyle.merge(
                            style: const TextStyle(color: Colors.white),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                if (slide.label.isNotEmpty)
                                  Text(
                                    slide.label.toUpperCase(),
                                    style: const TextStyle(fontSize: 11),
                                  ),
                                Text(
                                  slide.title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                if (slide.text.isNotEmpty)
                                  Text(
                                    slide.text,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
      if (widget.slides.length > 1)
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var i = 0; i < widget.slides.length; i++)
              Container(
                width: 7,
                height: 7,
                margin: const EdgeInsets.symmetric(horizontal: 3),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: i == _page ? AppColors.rose : AppColors.blush,
                ),
              ),
          ],
        ),
    ],
  );
}

class _CategoryTile extends StatelessWidget {
  const _CategoryTile({
    required this.name,
    required this.imageUrl,
    required this.onTap,
  });
  final String name;
  final String? imageUrl;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(right: 12),
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: SizedBox(
        width: 96,
        child: Column(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: SizedBox(
                width: 96,
                height: 104,
                child: ShopImage(imageUrl),
              ),
            ),
            const SizedBox(height: 4),
            Text(name, maxLines: 1, overflow: TextOverflow.ellipsis),
          ],
        ),
      ),
    ),
  );
}

class _Promise extends StatelessWidget {
  const _Promise(this.icon, this.title, this.text);
  final IconData icon;
  final String title;
  final String text;

  @override
  Widget build(BuildContext context) => ListTile(
    leading: Icon(icon, color: AppColors.rose),
    title: Text(title),
    subtitle: Text(text),
  );
}
