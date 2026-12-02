use laravel::http::UploadedFile;
use laravel::validation::{Field, RuleError, ValidationRule};

const BINARY: [&str; 6] = ["png", "jpg", "gif", "webp", "pdf", "zip"];
const TEXT: [&str; 4] = ["txt", "csv", "md", "log"];

/// The `mimes` rule reads a file's format from its bytes, which plain text doesn't have. This one
/// also accepts a text file, going by its name, as long as its bytes are UTF-8...
pub struct AttachmentFile;

impl ValidationRule for AttachmentFile {
    async fn validate(&self, field: &Field<'_>) -> Result<(), RuleError> {
        let Some(file) = field.value.and_then(|value| value.as_file()) else {
            return Ok(());
        };

        let allowed = match file.extension() {
            Some(extension) => BINARY.contains(&extension),
            None => is_text(file).await?,
        };

        if !allowed {
            return Err(field.reject("The :attribute must be an image, PDF, ZIP or text file."));
        }

        Ok(())
    }
}

async fn is_text(file: &UploadedFile) -> laravel::Result<bool> {
    let named_as_text = file
        .client_extension()
        .is_some_and(|extension| TEXT.contains(&extension.to_lowercase().as_str()));

    if !named_as_text {
        return Ok(false);
    }

    let bytes = file.bytes().await?;

    Ok(!bytes.contains(&0) && std::str::from_utf8(&bytes).is_ok())
}
