// Reuse Rossi's Core ML implementation without linking its Flutter plugin.
use std::{env, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    if env::var("CARGO_CFG_TARGET_OS").unwrap() != "macos" {
        return;
    }
    println!("cargo:rerun-if-env-changed=MACOSX_DEPLOYMENT_TARGET");
    println!("cargo:rerun-if-env-changed=DEVELOPER_DIR");
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let arch = match env::var("CARGO_CFG_TARGET_ARCH").unwrap().as_str() {
        "aarch64" => "arm64",
        "x86_64" => "x86_64",
        other => panic!("unsupported macOS architecture: {other}"),
    };
    let target = env::var("MACOSX_DEPLOYMENT_TARGET").unwrap_or_else(|_| "12.0".into());
    let mut swift = Command::new("xcrun");
    swift
        .args([
            "--sdk",
            "macosx",
            "swiftc",
            "-target",
            &format!("{arch}-apple-macosx{target}"),
            "-swift-version",
            "5",
            "-O",
            "-emit-library",
            "-static",
            "-module-name",
            "VenireReaderML",
            "-o",
        ])
        .arg(out.join("libVenireReaderML.a"));
    let classes = PathBuf::from("../../../../vendor/rossi/packages/coreml_upscale/macos/Classes");
    for file in [
        "CompiledModelCache",
        "ImageModel",
        "ImageProcessingModel",
        "ModelManager",
        "MultiArrayModel",
    ] {
        let path = classes.join(format!("{file}.swift"));
        println!("cargo:rerun-if-changed={}", path.display());
        swift.arg(path);
    }
    println!("cargo:rerun-if-changed=src/coreml.swift");
    assert!(
        swift
            .arg("src/coreml.swift")
            .status()
            .expect("xcrun swiftc")
            .success()
    );
    let swiftc = Command::new("xcrun")
        .args(["--find", "swiftc"])
        .output()
        .unwrap();
    let toolchain = PathBuf::from(String::from_utf8(swiftc.stdout).unwrap().trim());
    let runtime = toolchain.parent().unwrap().join("../lib/swift/macosx");
    println!("cargo:rustc-link-search=native={}", runtime.display());
    println!("cargo:rustc-link-search=native=/usr/lib/swift");
    println!("cargo:rustc-link-search=native={}", out.display());
    println!("cargo:rustc-link-lib=static=VenireReaderML");
    // Standalone cargo test --manifest-path from outside workbench does
    // not inherit its deployment target. Rust may use the back-deploy rpath.
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
}
