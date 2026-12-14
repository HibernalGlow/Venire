use std::{env, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rustc-check-cfg=cfg(xsh_archive)");
    let root = PathBuf::from("../../vendor/xsh");
    for file in [
        "go.mod", "go.sum", "venire", "core", "models", "utils", "internal",
    ] {
        println!("cargo:rerun-if-changed={}", root.join(file).display());
    }
    let os = env::var("CARGO_CFG_TARGET_OS").unwrap();
    let target = env::var("TARGET").unwrap();
    let goos = match os.as_str() {
        "macos" => "darwin",
        "ios" => "ios",
        "linux" if target == env::var("HOST").unwrap() => "linux",
        // Android requires c-shared. Gradle builds and stages it per requested ABI.
        _ => return,
    };
    let (arch, apple) = match env::var("CARGO_CFG_TARGET_ARCH").unwrap().as_str() {
        "aarch64" => ("arm64", "arm64"),
        "x86_64" => ("amd64", "x86_64"),
        _ => return,
    };
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let mut cmd = Command::new("go");
    if goos != "linux" {
        let (sdk, min) = match goos {
            "ios" if target.ends_with("-sim") || arch == "amd64" => {
                ("iphonesimulator", "-mios-simulator-version-min=13.0")
            }
            "ios" => ("iphoneos", "-miphoneos-version-min=13.0"),
            _ => ("macosx", "-mmacosx-version-min=11.0"),
        };
        cmd.env("CC", format!("xcrun --sdk {sdk} clang -arch {apple} {min}"));
    }
    let status = cmd
        .current_dir(root)
        .env("CGO_ENABLED", "1")
        .env("GOOS", goos)
        .env("GOARCH", arch)
        .args([
            "build",
            "-mod=readonly",
            "-trimpath",
            "-buildmode=c-archive",
            "-ldflags=-s -w",
            "-o",
        ])
        .arg(out.join("libvenire_xsh.a"))
        .arg("./venire")
        .status()
        .expect("install Go and initialize vendor/xsh");
    assert!(status.success(), "cannot build vendor/xsh/venire");
    println!("cargo:rustc-cfg=xsh_archive");
    println!("cargo:rustc-link-search=native={}", out.display());
    println!("cargo:rustc-link-lib=static=venire_xsh");
    if goos != "linux" {
        for lib in ["CoreFoundation", "Security", "resolv"] {
            let kind = if lib == "resolv" {
                "dylib"
            } else {
                "framework"
            };
            println!("cargo:rustc-link-lib={kind}={lib}");
        }
    }
}
