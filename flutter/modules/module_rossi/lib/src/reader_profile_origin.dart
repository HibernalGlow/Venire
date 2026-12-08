import 'package:venire_contracts/venire_contracts.dart';

// Ptilo sends ptilo://illust/... even for Pixiv and third-party sources.
// The source ID belongs to the artwork, not to the requesting module.
bool usesPtiloReaderProfile(OpenMediaRequest request) =>
    Uri.tryParse(request.uri)?.scheme == 'ptilo';
