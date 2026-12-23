Pod::Spec.new do |s|
  s.name             = 'flutter_gpui_host'
  s.version          = '0.1.0'
  s.summary          = 'Embed GPUI views inside Flutter macOS apps via IOSurface textures.'
  s.description      = <<-DESC
Host plugin that renders GPUI scenes into IOSurface-backed Metal textures
composited via FlutterTexture while keeping AppKit input, focus, and IME native.
                       DESC
  s.homepage         = 'https://github.com/HibernalGlow'
  s.license          = { :type => 'Apache-2.0', :file => '../LICENSE' }
  s.author           = { 'HibernalGlow' => 'dev@hibernalglow.local' }

  s.source           = { :path => '.' }
  s.source_files     = 'Classes/**/*'
  s.dependency 'FlutterMacOS'

  s.platform = :osx, '13.0'
  s.frameworks = 'Cocoa', 'Metal', 'CoreVideo'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.swift_version = '5.0'
end
