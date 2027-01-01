import Foundation
import LocalAuthentication
import Security
#if canImport(Translation) && compiler(>=6.2)
import Translation
#endif

// Private C ABI with macos.rs. A non-null output is always strdup-owned.
// The only account selectors are provider IDs. Both user fields are secret data.
private let service = "io.github.hibernalglow.venire.nsh.ptilo.detailTranslation.v1"

@_cdecl("venire_ptilo_translation_keychain")
public func translationKeychain(
    _ operation: Int32, _ provider: Int32, _ input: UnsafePointer<CChar>?,
    _ output: UnsafeMutablePointer<UnsafeMutablePointer<CChar>?>
) -> Int32 {
    autoreleasepool {
        let slot: String
        switch provider {
        case 1: slot = "baidu"
        case 2: slot = "microsoft"
        default: return 2
        }
        // Legacy login-keychain ACLs can display a prompt even for a silent
        // query. Require the app-scoped Data Protection keychain instead.
        let context = LAContext()
        context.interactionNotAllowed = true
        var query: [CFString: Any] = [
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: service,
            kSecAttrAccount: slot,
            kSecAttrSynchronizable: false,
            kSecUseDataProtectionKeychain: true,
            kSecUseAuthenticationContext: context,
        ]
        let status: OSStatus
        switch operation {
        case 0: // Existence only. Never request password bytes while probing.
            status = SecItemCopyMatching(query as CFDictionary, nil)
        case 1:
            query[kSecReturnData] = true
            query[kSecMatchLimit] = kSecMatchLimitOne
            var item: CFTypeRef?
            status = SecItemCopyMatching(query as CFDictionary, &item)
            if status == errSecSuccess {
                guard let data = item as? Data, !data.contains(0),
                      let json = String(data: data, encoding: .utf8),
                      let copy = strdup(json) else { return 2 }
                output.pointee = copy
            }
        case 2:
            guard let input else { return 2 }
            let data = Data(bytes: input, count: strlen(input))
            var entry = query
            entry[kSecAttrAccessible] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            entry[kSecValueData] = data
            let added = SecItemAdd(entry as CFDictionary, nil)
            status = added == errSecDuplicateItem
                ? SecItemUpdate(query as CFDictionary, [kSecValueData: data] as CFDictionary)
                : added
        default: return 2
        }
        switch status {
        case errSecSuccess: return 0
        case errSecItemNotFound: return 1
        case errSecInteractionNotAllowed, errSecAuthFailed: return 3
        case errSecMissingEntitlement: return 4
        default: return 2
        }
    }
}

@_cdecl("venire_ptilo_apple_available")
public func appleAvailable() -> Int32 {
    #if canImport(Translation) && compiler(>=6.2)
    if #available(macOS 26, *) { return 1 }
    #endif
    return 0
}

#if canImport(Translation) && compiler(>=6.2)
private struct Batch: Decodable {
    let source: String
    let target: String
    let texts: [String]
}

// The blocking worker has a deadline. Only the worker accesses the C pointers,
// even if a cancelled session completes after the worker has returned.
private final class Reply: @unchecked Sendable {
    let ready = DispatchSemaphore(value: 0)
    var status: Int32 = 4
    var json: String?
}
#endif

@_cdecl("venire_ptilo_apple_translate")
public func appleTranslate(
    _ input: UnsafePointer<CChar>,
    _ output: UnsafeMutablePointer<UnsafeMutablePointer<CChar>?>
) -> Int32 {
    #if canImport(Translation) && compiler(>=6.2)
    guard #available(macOS 26, *), !Thread.isMainThread else { return 1 }
    guard let batch = try? JSONDecoder().decode(Batch.self, from: Data(bytes: input, count: strlen(input)))
    else { return 4 }
    let reply = Reply()
    let task = Task.detached {
        defer { reply.ready.signal() }
        let session = TranslationSession(
            installedSource: Locale.Language(identifier: batch.source),
            target: Locale.Language(identifier: batch.target)
        )
        do {
            let responses = try await session.translations(
                from: batch.texts.map { TranslationSession.Request(sourceText: $0) }
            )
            let data = try JSONEncoder().encode(responses.map { $0.targetText })
            reply.json = String(data: data, encoding: .utf8)
            reply.status = 0
        } catch TranslationError.notInstalled {
            reply.status = 2
        } catch TranslationError.unsupportedSourceLanguage,
                TranslationError.unsupportedTargetLanguage,
                TranslationError.unsupportedLanguagePairing {
            reply.status = 3
        } catch {
            reply.status = 4
        }
    }
    guard reply.ready.wait(timeout: .now() + 60) == .success else {
        task.cancel()
        return 5
    }
    guard reply.status == 0 else { return reply.status }
    guard let json = reply.json, let copy = strdup(json) else { return 4 }
    output.pointee = copy
    return 0
    #else
    return 1
    #endif
}
