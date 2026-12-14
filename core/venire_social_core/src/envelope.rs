//! One independently provisioned 256-bit device-group key, never included in sync data.
use crate::session::{XSessionBroker, XSessionError as Error, XSessionReference};
use base64::{Engine, engine::general_purpose::STANDARD};
use ring::{
    aead::{self, Aad, LessSafeKey, Nonce, UnboundKey},
    rand::{SecureRandom, SystemRandom},
};
use serde::{Deserialize, Serialize};
use zeroize::Zeroizing;

#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EncryptedXSessionEnvelope {
    version: u8,
    reference: String,
    nonce: String,
    ciphertext: String,
}

fn key(encoded: &str) -> Result<LessSafeKey, Error> {
    if encoded.len() != 44 {
        return Err(Error::SyncFailed);
    }
    let raw = Zeroizing::new(STANDARD.decode(encoded).map_err(|_| Error::SyncFailed)?);
    UnboundKey::new(&aead::AES_256_GCM, &raw)
        .map(LessSafeKey::new)
        .map_err(|_| Error::SyncFailed)
}
fn aad(reference: &str) -> Aad<Vec<u8>> {
    Aad::from(format!("venire.x.session.v1/{reference}").into_bytes())
}

impl XSessionBroker {
    pub fn seal(
        &self,
        reference: &XSessionReference,
        secret: &str,
    ) -> Result<EncryptedXSessionEnvelope, Error> {
        let session = self.resolve(reference)?;
        let mut bytes = Zeroizing::new(
            serde_json::to_vec(&session.credentials).map_err(|_| Error::SyncFailed)?,
        );
        let mut nonce = [0; 12];
        SystemRandom::new()
            .fill(&mut nonce)
            .map_err(|_| Error::SyncFailed)?;
        let reference = reference.to_string();
        key(secret)?
            .seal_in_place_append_tag(
                Nonce::assume_unique_for_key(nonce),
                aad(&reference),
                &mut *bytes,
            )
            .map_err(|_| Error::SyncFailed)?;
        Ok(EncryptedXSessionEnvelope {
            version: 1,
            reference,
            nonce: STANDARD.encode(nonce),
            ciphertext: STANDARD.encode(&bytes),
        })
    }

    pub fn restore(
        &self,
        envelope: EncryptedXSessionEnvelope,
        secret: &str,
    ) -> Result<XSessionReference, Error> {
        if envelope.version != 1 || envelope.ciphertext.len() > 16384 || envelope.nonce.len() != 16
        {
            return Err(Error::SyncFailed);
        }
        let reference = envelope.reference.parse().map_err(|_| Error::SyncFailed)?;
        let nonce = STANDARD
            .decode(envelope.nonce)
            .map_err(|_| Error::SyncFailed)?;
        let mut body = Zeroizing::new(
            STANDARD
                .decode(envelope.ciphertext)
                .map_err(|_| Error::SyncFailed)?,
        );
        let raw = key(secret)?
            .open_in_place(
                Nonce::try_assume_unique_for_key(&nonce).map_err(|_| Error::SyncFailed)?,
                aad(&envelope.reference),
                &mut body,
            )
            .map_err(|_| Error::SyncFailed)?;
        let credentials = serde_json::from_slice(raw).map_err(|_| Error::SyncFailed)?;
        self.install(reference, credentials)
    }
}
