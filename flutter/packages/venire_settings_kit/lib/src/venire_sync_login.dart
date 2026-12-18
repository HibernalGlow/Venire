import 'package:flutter/material.dart';

/// FlClash WebDAVForm interaction, adapted to host-owned controllers and labels.
/// A saved secret is a hint only. It never enters the editable value or autofill.
class VenireSecretField extends StatefulWidget {
  const VenireSecretField({
    super.key,
    required this.fieldKey,
    required this.controller,
    required this.label,
    required this.saved,
    required this.savedLabel,
    required this.show,
    required this.hide,
    required this.onSubmit,
    this.validator,
  });
  final Key fieldKey;
  final TextEditingController controller;
  final String label, savedLabel, show, hide;
  final bool saved;
  final VoidCallback onSubmit;
  final FormFieldValidator<String>? validator;
  @override
  State<VenireSecretField> createState() => _VenireSecretFieldState();
}

class _VenireSecretFieldState extends State<VenireSecretField> {
  bool visible = false;
  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_update);
  }

  @override
  void didUpdateWidget(VenireSecretField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.controller != oldWidget.controller) {
      oldWidget.controller.removeListener(_update);
      widget.controller.addListener(_update);
      visible = false;
    }
  }

  void _update() {
    setState(() {
      if (widget.controller.text.isEmpty) visible = false;
    });
  }

  @override
  void dispose() {
    widget.controller.removeListener(_update);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TextFormField(
    key: widget.fieldKey,
    controller: widget.controller,
    obscureText: !visible,
    enableSuggestions: false,
    autocorrect: false,
    textInputAction: TextInputAction.done,
    onFieldSubmitted: (_) => widget.onSubmit(),
    validator: widget.validator,
    decoration: InputDecoration(
      labelText: widget.label,
      floatingLabelBehavior: FloatingLabelBehavior.always,
      hintText: widget.saved ? '••••••••' : null,
      helperText: widget.saved && widget.controller.text.isEmpty
          ? widget.savedLabel
          : null,
      helperMaxLines: 3,
      errorMaxLines: 3,
      suffixIcon: IconButton(
        tooltip: visible ? widget.hide : widget.show,
        onPressed: widget.controller.text.isEmpty
            ? null
            : () => setState(() => visible = !visible),
        icon: Icon(
          visible ? Icons.visibility_off_outlined : Icons.visibility_outlined,
        ),
      ),
    ),
  );
}

class VenireWebDavForm extends StatelessWidget {
  const VenireWebDavForm({
    super.key,
    required this.url,
    required this.user,
    required this.password,
    required this.saved,
    required this.urlLabel,
    required this.userLabel,
    required this.passwordLabel,
    required this.savedLabel,
    required this.invalidUrl,
    required this.requiredValue,
    required this.show,
    required this.hide,
    required this.onTargetChanged,
    required this.onSubmit,
    required this.httpWarning,
  });
  final TextEditingController url, user, password;
  final String urlLabel,
      userLabel,
      passwordLabel,
      savedLabel,
      invalidUrl,
      requiredValue,
      show,
      hide,
      httpWarning;
  final bool saved;
  final VoidCallback onTargetChanged, onSubmit;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      TextFormField(
        key: const ValueKey('sync_webdav_url'),
        controller: url,
        decoration: InputDecoration(
          labelText: urlLabel,
          hintText: 'https://dav.jianguoyun.com/dav/',
          errorMaxLines: 3,
        ),
        keyboardType: TextInputType.url,
        autocorrect: false,
        textInputAction: TextInputAction.next,
        onChanged: (_) => onTargetChanged(),
        validator: (v) {
          final uri = Uri.tryParse(v?.trim() ?? '');
          return uri != null &&
                  ['http', 'https'].contains(uri.scheme) &&
                  uri.host.isNotEmpty &&
                  uri.userInfo.isEmpty &&
                  !uri.hasFragment &&
                  !uri.hasQuery
              ? null
              : invalidUrl;
        },
      ),
      if (url.text.trim().toLowerCase().startsWith('http://'))
        Text(
          httpWarning,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
      const SizedBox(height: 10),
      TextFormField(
        key: const ValueKey('sync_webdav_user'),
        controller: user,
        decoration: InputDecoration(labelText: userLabel),
        autocorrect: false,
        textInputAction: TextInputAction.next,
        onChanged: (_) => onTargetChanged(),
        validator: (v) => (v ?? '').trim().isEmpty ? requiredValue : null,
      ),
      const SizedBox(height: 10),
      VenireSecretField(
        fieldKey: const ValueKey('sync_webdav_pass'),
        controller: password,
        label: passwordLabel,
        saved: saved,
        savedLabel: savedLabel,
        show: show,
        hide: hide,
        onSubmit: onSubmit,
        validator: (v) => !saved && (v ?? '').isEmpty ? requiredValue : null,
      ),
    ],
  );
}
