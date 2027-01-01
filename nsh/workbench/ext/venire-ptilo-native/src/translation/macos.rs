//! Private Swift boundary. No OSStatus, secret, or Swift error text crosses
//! the public dispatcher. See Platform.swift for ownership and status codes.

use super::{Batch, Credentials, Failure, Host, Platform, Provider, Result};
use serde::{Serialize, de::DeserializeOwned};
use std::ffi::{CStr, CString, c_char};
use std::ptr;

unsafe extern "C" {
    fn venire_ptilo_translation_keychain(
        operation: i32,
        provider: i32,
        input: *const c_char,
        output: *mut *mut c_char,
    ) -> i32;
    fn venire_ptilo_apple_available() -> i32;
    fn venire_ptilo_apple_translate(input: *const c_char, output: *mut *mut c_char) -> i32;
}

fn encode(value: &impl Serialize) -> Result<CString> {
    let json = serde_json::to_vec(value).map_err(|_| Failure::Argument)?;
    CString::new(json).map_err(|_| Failure::Argument)
}

struct Output(*mut c_char);

impl Output {
    fn decode<T: DeserializeOwned>(&self, failure: Failure) -> Result<T> {
        if self.0.is_null() {
            return Err(failure);
        }
        // SAFETY: the Swift functions only assign a strdup'd JSON string.
        let bytes = unsafe { CStr::from_ptr(self.0) }.to_bytes();
        serde_json::from_slice(bytes).map_err(|_| failure)
    }
}

impl Drop for Output {
    fn drop(&mut self) {
        // SAFETY: exclusive ownership of a strdup allocation or null.
        unsafe { libc::free(self.0.cast()) };
    }
}

enum Keychain<'a> {
    Probe,
    Read,
    Write(&'a Credentials),
}

fn keychain(provider: Provider, action: Keychain<'_>) -> Result<Output> {
    let (operation, payload) = match action {
        Keychain::Probe => (0, None),
        Keychain::Read => (1, None),
        Keychain::Write(credentials) => (2, Some(encode(credentials)?)),
    };
    let mut output = Output(ptr::null_mut());
    let input = payload.as_ref().map_or(ptr::null(), |s| s.as_ptr());
    // SAFETY: synchronous call, input and output live for its entire duration.
    let status = unsafe {
        venire_ptilo_translation_keychain(operation, provider as i32, input, &mut output.0)
    };
    match status {
        0 => Ok(output),
        1 if operation != 2 => Err(Failure::Credentials),
        3 => Err(Failure::StoreLocked),
        4 => Err(Failure::StoreEntitlement),
        _ => Err(Failure::StoreUnavailable),
    }
}

impl Platform for Host {
    fn apple_available(&self) -> bool {
        // SAFETY: a parameterless OS/SDK availability check, no session.
        unsafe { venire_ptilo_apple_available() == 1 }
    }

    fn apple(&self, batch: &Batch) -> Result<Vec<String>> {
        let input = encode(batch)?;
        let mut output = Output(ptr::null_mut());
        // SAFETY: Swift copies the input before starting a task and only
        // assigns the output on the calling worker, never after returning.
        let status = unsafe { venire_ptilo_apple_translate(input.as_ptr(), &mut output.0) };
        match status {
            0 => output.decode(Failure::InvalidResponse),
            1 => Err(Failure::Unavailable),
            2 => Err(Failure::NotInstalled),
            3 => Err(Failure::Unsupported),
            5 => Err(Failure::Timeout),
            _ => Err(Failure::Apple),
        }
    }

    fn configured(&self, provider: Provider) -> Result<bool> {
        match keychain(provider, Keychain::Probe) {
            Ok(_) => Ok(true),
            Err(Failure::Credentials) => Ok(false),
            Err(error) => Err(error),
        }
    }

    fn read(&self, provider: Provider) -> Result<Credentials> {
        keychain(provider, Keychain::Read)?.decode(Failure::Credentials)
    }

    fn write(&self, provider: Provider, credentials: &Credentials) -> Result<()> {
        keychain(provider, Keychain::Write(credentials)).map(drop)
    }
}
