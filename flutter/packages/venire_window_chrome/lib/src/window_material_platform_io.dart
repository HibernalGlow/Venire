import 'dart:io';

String get operatingSystem => Platform.operatingSystem;
String get resolvedExecutable => Platform.resolvedExecutable;
String? environment(String name) => Platform.environment[name];
bool fileExists(String path) => File(path).existsSync();
