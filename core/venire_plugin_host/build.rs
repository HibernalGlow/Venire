use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rustc-check-cfg=cfg(go_hub_available)");
    for input in [
        "PATH",
        "GOFLAGS",
        "GOEXPERIMENT",
        "CC",
        "CGO_CFLAGS",
        "CGO_LDFLAGS",
        "SDKROOT",
        "DEVELOPER_DIR",
        "MACOSX_DEPLOYMENT_TARGET",
        "IPHONEOS_DEPLOYMENT_TARGET",
        "ANDROID_NDK_HOME",
        "VENIRE_GO_HUB_CC",
    ] {
        println!("cargo:rerun-if-env-changed={input}");
    }

    let go_root = PathBuf::from("../../core_go/venire_go_hub");
    println!("cargo:rerun-if-changed={}", go_root.display());
    let target = env::var("TARGET").unwrap();
    let host = env::var("HOST").unwrap();
    let os = env::var("CARGO_CFG_TARGET_OS").unwrap();
    let mobile = env::var_os("CARGO_FEATURE_MOBILE_GO_HUB").is_some();
    let (goarch, arch) = match env::var("CARGO_CFG_TARGET_ARCH").as_deref() {
        Ok("aarch64") => ("arm64", "arm64"),
        Ok("x86_64") => ("amd64", "x86_64"),
        _ => return,
    };
    let goos = match os.as_str() {
        "macos" => "darwin",
        "linux" if target == host => "linux",
        "ios" if mobile => "ios",
        "android" if mobile && goarch == "arm64" => "android",
        _ => return,
    };

    let module = fs::read_to_string(go_root.join("go.mod")).expect("missing Go Hub module");
    let version = module
        .lines()
        .find_map(|l| l.strip_prefix("go "))
        .expect("pin Go in go.mod");
    let go_version = Command::new("go")
        .args(["env", "GOVERSION"])
        .env("GOTOOLCHAIN", "local")
        .output()
        .expect("install the Go toolchain pinned in the Go Hub go.mod");
    assert!(go_version.status.success(), "go env GOVERSION failed");
    assert_eq!(
        String::from_utf8_lossy(&go_version.stdout).trim(),
        format!("go{version}"),
        "the Go Hub requires the exact Go toolchain pinned in go.mod"
    );

    let out_dir = PathBuf::from(env::var_os("OUT_DIR").expect("Cargo sets OUT_DIR"));
    let mut cmd = Command::new("go");
    cmd.current_dir(&go_root)
        .env("GOTOOLCHAIN", "local")
        .env("GOWORK", "off")
        .env("CGO_ENABLED", "1")
        .env("GOOS", goos)
        .env("GOARCH", goarch)
        .args(["build", "-mod=readonly", "-trimpath"]);
    if let Some(cc) = env::var_os("VENIRE_GO_HUB_CC") {
        cmd.env("CC", cc);
    } else if goos == "android" {
        let ndk = PathBuf::from(
            env::var_os("ANDROID_NDK_HOME").expect("set ANDROID_NDK_HOME or VENIRE_GO_HUB_CC"),
        );
        let prebuilt = if host.contains("darwin") {
            "darwin-x86_64"
        } else {
            "linux-x86_64"
        };
        cmd.env(
            "CC",
            ndk.join("toolchains/llvm/prebuilt")
                .join(prebuilt)
                .join("bin/aarch64-linux-android24-clang"),
        );
    } else if goos == "ios" || goos == "darwin" {
        let (sdk, deployment, min) = if goos == "darwin" {
            ("macosx", "MACOSX_DEPLOYMENT_TARGET", "-mmacosx-version-min")
        } else if target.ends_with("-sim") || goarch == "amd64" {
            (
                "iphonesimulator",
                "IPHONEOS_DEPLOYMENT_TARGET",
                "-mios-simulator-version-min",
            )
        } else {
            (
                "iphoneos",
                "IPHONEOS_DEPLOYMENT_TARGET",
                "-miphoneos-version-min",
            )
        };
        let minimum = env::var(deployment)
            .unwrap_or_else(|_| if goos == "ios" { "13.0" } else { "11.0" }.into());
        cmd.env(
            "CC",
            format!("xcrun --sdk {sdk} clang -arch {arch} {min}={minimum}"),
        );
    }

    // Go rejects c-archive on android/arm64. The APK must package this sibling library.
    let (mode, file, kind) = if goos == "android" {
        // Give the library a stable identity independent of Cargo's hashed OUT_DIR.
        cmd.arg("-ldflags=-extldflags=-Wl,-soname,libvenire_go_hub.so,-z,max-page-size=16384");
        ("c-shared", "libvenire_go_hub.so", "dylib")
    } else {
        ("c-archive", "libvenire_go_hub.a", "static")
    };
    let status = cmd
        .arg(format!("-buildmode={mode}"))
        .arg("-o")
        .arg(out_dir.join(file))
        .arg(".")
        .status()
        .expect("failed to execute the pinned Go compiler");
    assert!(
        status.success(),
        "failed to build the Go Hub {mode} for {target}"
    );
    println!("cargo:rustc-cfg=go_hub_available");
    println!("cargo:rustc-link-search=native={}", out_dir.display());
    println!("cargo:rustc-link-lib={kind}=venire_go_hub");
    if goos == "darwin" || goos == "ios" {
        for framework in ["CoreFoundation", "Security"] {
            println!("cargo:rustc-link-lib=framework={framework}");
        }
        println!("cargo:rustc-link-lib=dylib=resolv");
    }
}
