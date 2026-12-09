// Venire port shim: narrow replacement for Prisma SettingsService (Isar-backed).
// Only getSettings/updateSettings are used by the artists feature.
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'package:module_prisma/src/prisma_port/shim/app_settings.dart';
import 'package:module_prisma/src/prisma_port/shim/failure.dart';
import 'package:module_prisma/src/prisma_port/shim/result.dart';

export 'package:module_prisma/src/prisma_port/shim/app_settings.dart';

class SettingsService {
  SettingsService();

  static const _key = 'venire.prisma_port.app_settings';

  Future<Result<AppSettings>> getSettings() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_key);
      if (raw == null || raw.isEmpty) return const Success(AppSettings.defaults);
      return Success(AppSettings.fromJson(jsonDecode(raw) as Map<String, dynamic>));
    } catch (e) {
      return Error(Failure(code: 'prisma_port.settings', message: e.toString(), details: e));
    }
  }

  Future<Result<void>> updateSettings(AppSettings settings) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_key, jsonEncode(settings.toJson()));
      return const Success(null);
    } catch (e) {
      return Error(Failure(code: 'prisma_port.settings', message: e.toString(), details: e));
    }
  }
}
