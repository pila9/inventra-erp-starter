import 'package:material_ui/material_ui.dart';

import 'account_screen.dart';
import 'api.dart';
import 'bag_screen.dart';
import 'chat_screen.dart';
import 'home_screen.dart';
import 'maintenance_screen.dart';
import 'shop_screen.dart';
import 'state.dart';
import 'theme.dart';

void main() => runApp(ShopApp(state: AppState(ShopApi())));

class ShopApp extends StatelessWidget {
  const ShopApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Peace LiLy',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: RootScreen(state: state),
    );
  }
}

class RootScreen extends StatefulWidget {
  const RootScreen({super.key, required this.state});
  final AppState state;

  @override
  State<RootScreen> createState() => _RootScreenState();
}

class _RootScreenState extends State<RootScreen> {
  int _tab = 0;
  String _section = '';

  // Re-read the shop on return, so closing or reopening it is noticed.
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_changeTab);
    widget.state.start();
    _lifecycle = AppLifecycleListener(onResume: widget.state.loadCatalog);
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    widget.state.removeListener(_changeTab);
    super.dispose();
  }

  void _changeTab() {
    final tab = widget.state.goToTab;
    if (tab == null) return;
    widget.state.goToTab = null;
    setState(() => _tab = tab);
  }

  void _openShop([String section = '']) => setState(() {
    _section = section;
    _tab = 1;
  });

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) {
        if (!state.ready) {
          return const Scaffold(
            body: Center(
              child: CircularProgressIndicator(color: AppColors.rose),
            ),
          );
        }
        if (state.catalog?.maintenance != null) {
          return MaintenanceScreen(state: state);
        }
        final pages = [
          HomeScreen(state: state, onOpenShop: _openShop),
          ShopScreen(
            key: ValueKey(_section),
            state: state,
            initialSection: _section,
          ),
          BagScreen(
            state: state,
            onSignIn: () => setState(() => _tab = 3),
            onBrowse: () => _openShop(),
          ),
          AccountScreen(state: state),
        ];
        return Scaffold(
          body: SafeArea(
            child: IndexedStack(index: _tab, children: pages),
          ),
          // Not on the Bag tab, where it could cover the Place order button.
          floatingActionButton: _tab == 2
              ? null
              : FloatingActionButton(
                  tooltip: 'Chat with us',
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => ChatScreen(state: state),
                    ),
                  ),
                  child: const Icon(Icons.chat_bubble_outline),
                ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: _tab,
            onDestinationSelected: (i) => setState(() {
              if (i == 1) _section = _tab == 1 ? _section : '';
              _tab = i;
            }),
            destinations: [
              const NavigationDestination(
                icon: Icon(Icons.home_outlined),
                selectedIcon: Icon(Icons.home),
                label: 'Home',
              ),
              const NavigationDestination(
                icon: Icon(Icons.storefront_outlined),
                selectedIcon: Icon(Icons.storefront),
                label: 'Shop',
              ),
              NavigationDestination(
                icon: Badge(
                  isLabelVisible: state.bagCount > 0,
                  label: Text('${state.bagCount}'),
                  child: const Icon(Icons.shopping_bag_outlined),
                ),
                selectedIcon: const Icon(Icons.shopping_bag),
                label: 'Bag',
              ),
              const NavigationDestination(
                icon: Icon(Icons.person_outline),
                selectedIcon: Icon(Icons.person),
                label: 'Account',
              ),
            ],
          ),
        );
      },
    );
  }
}
