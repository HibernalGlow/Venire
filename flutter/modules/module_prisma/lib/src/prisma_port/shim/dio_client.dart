// Venire port shim: minimal DioClient (no native adapter / TLS policy yet).
import 'package:dio/dio.dart';

import 'package:module_prisma/src/prisma_port/shim/app_headers.dart';

class DioClient {
  DioClient()
      : dio = Dio(BaseOptions(
          connectTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(seconds: 30),
          headers: {'User-Agent': AppHeaders.defaultUserAgent},
        ));

  final Dio dio;
}
