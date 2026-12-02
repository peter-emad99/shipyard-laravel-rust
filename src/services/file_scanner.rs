use async_trait::async_trait;
use laravel::container::singleton;
use laravel::http::UploadedFile;

/// Looks at an upload before it's stored. Handlers ask for `Inject<dyn FileScanner>`, so moving to
/// a real antivirus server changes the registration below and nothing else...
#[async_trait]
pub trait FileScanner: Send + Sync {
    async fn is_safe(&self, file: &UploadedFile) -> laravel::Result<bool>;
}

/// The harmless text every antivirus program agrees to call a virus, split so that one doesn't
/// object to this file...
const EICAR: &str = concat!("EICAR-STANDARD-", "ANTIVIRUS-TEST-FILE");

pub struct SignatureScanner;

#[singleton(as = dyn FileScanner)]
async fn signature_scanner() -> laravel::Result<SignatureScanner> {
    Ok(SignatureScanner)
}

#[async_trait]
impl FileScanner for SignatureScanner {
    #[tracing::instrument(skip_all, fields(file.size = file.size()))]
    async fn is_safe(&self, file: &UploadedFile) -> laravel::Result<bool> {
        let bytes = file.bytes().await?;

        Ok(!bytes.windows(EICAR.len()).any(|window| window == EICAR.as_bytes()))
    }
}
