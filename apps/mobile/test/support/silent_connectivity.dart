/// Connectivity that never talks to the platform plugin.
///
/// `AppShell` starts a real observer so the dial ladder can tell Wi‑Fi from cellular. In a widget
/// test that plugin call never completes, the loading spinner never stops, and `pumpAndSettle`
/// times out. Tests that only need the empty shell inject this instead.
library;

import 'dart:async';

import 'package:envoydev_mobile/services/connectivity_observer.dart';

class SilentConnectivity implements ConnectivityObserver {
  @override
  Stream<void> get onBecameOnline => const Stream.empty();

  @override
  Stream<void> get onNetworkTypeChanged => const Stream.empty();

  @override
  bool? get isOnWifi => false;

  @override
  Future<void> start() async {}

  @override
  Future<void> dispose() async {}
}
