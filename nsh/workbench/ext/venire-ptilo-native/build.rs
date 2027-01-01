// As in venire-reader, link a private Swift archive into the native module.
// No Flutter plugin, CLI subprocess or Swift runtime build at request time.
use std::{env, path::PathBuf, process::Command};

fn main() {
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("macos") {
        return;
    }
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed=src/translation/Platform.swift");
    println!("cargo:rerun-if-changed=src/ArtworkDrag.swift");
    println!("cargo:rerun-if-env-changed=MACOSX_DEPLOYMENT_TARGET");
    println!("cargo:rerun-if-env-changed=DEVELOPER_DIR");
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let arch = match env::var("CARGO_CFG_TARGET_ARCH").unwrap().as_str() {
        "aarch64" => "arm64",
        "x86_64" => "x86_64",
        other => panic!("unsupported macOS architecture: {other}"),
    };
    let target = env::var("MACOSX_DEPLOYMENT_TARGET").unwrap_or_else(|_| "12.0".into());
    let swiftc = Command::new("xcrun")
        .args(["--find", "swiftc"])
        .output()
        .unwrap();
    assert!(swiftc.status.success(), "swiftc required for macOS");
    let swiftc = PathBuf::from(String::from_utf8(swiftc.stdout).unwrap().trim());
    let runtime = swiftc.parent().unwrap().join("../lib/swift/macosx");
    let status = Command::new("xcrun")
        .args([
            "--sdk",
            "macosx",
            "swiftc",
            "-target",
            &format!("{arch}-apple-macosx{target}"),
            "-swift-version",
            "5",
            "-O",
            "-parse-as-library",
            "-emit-library",
            "-static",
            "-module-name",
            "VenirePtiloTranslation",
            "src/translation/Platform.swift",
            "src/ArtworkDrag.swift",
            "-o",
        ])
        .arg(out.join("libVenirePtiloTranslation.a"))
        .status()
        .expect("xcrun swiftc");
    assert!(
        status.success(),
        "could not compile Ptilo translation bridge"
    );
    println!("cargo:rustc-link-search=native={}", runtime.display());
    println!("cargo:rustc-link-search=native=/usr/lib/swift");
    println!("cargo:rustc-link-search=native={}", out.display());
    println!("cargo:rustc-link-lib=static=VenirePtiloTranslation");
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
}
