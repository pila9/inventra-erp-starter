// Draws the app icon and splash picture (a flower on the shop's rose color) into assets/brand/.
// Run it with:  flutter test tool/generate_icons_test.dart
// Then apply it with:  dart run flutter_launcher_icons && dart run flutter_native_splash:create
import 'dart:io';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';

const rose = ui.Color(0xFFB0476B);
const blush = ui.Color(0xFFFBEFF3);
const white = ui.Color(0xFFFFFFFF);

/// A six-petal flower centered on [size]/2. [scale] 1.0 is a flower about 62% of the picture wide.
void drawFlower(ui.Canvas canvas, double size, {required double scale, required ui.Color petals}) {
  final c = ui.Offset(size / 2, size / 2);
  final reach = size * 0.31 * scale; // distance from the middle to a petal tip
  final petalPaint = ui.Paint()..color = petals;
  for (var i = 0; i < 6; i++) {
    canvas.save();
    canvas.translate(c.dx, c.dy);
    canvas.rotate(i * pi / 3);
    canvas.drawOval(
      ui.Rect.fromCenter(center: ui.Offset(0, -reach * 0.55), width: reach * 0.62, height: reach * 1.1),
      petalPaint,
    );
    canvas.restore();
  }
  canvas.drawCircle(c, reach * 0.26, ui.Paint()..color = rose);
  canvas.drawCircle(c, reach * 0.17, ui.Paint()..color = blush);
}

Future<void> save(String name, int size, void Function(ui.Canvas) draw) async {
  final recorder = ui.PictureRecorder();
  draw(ui.Canvas(recorder, ui.Rect.fromLTWH(0, 0, size.toDouble(), size.toDouble())));
  final image = await recorder.endRecording().toImage(size, size);
  final bytes = (await image.toByteData(format: ui.ImageByteFormat.png))!;
  File('assets/brand/$name').writeAsBytesSync(bytes.buffer.asUint8List());
}

void main() {
  test('draw the brand pictures', () async {
    const s = 1024.0;
    await save('icon.png', 1024, (canvas) {
      canvas.drawRect(const ui.Rect.fromLTWH(0, 0, s, s), ui.Paint()..color = rose);
      drawFlower(canvas, s, scale: 1.0, petals: white);
    });
    // Android crops the foreground to a circle or rounded square, so it stays inside the middle 66%.
    await save('icon_foreground.png', 1024, (canvas) => drawFlower(canvas, s, scale: 0.78, petals: white));
    await save('splash_logo.png', 1024, (canvas) => drawFlower(canvas, s, scale: 0.8, petals: white));
  });
}
