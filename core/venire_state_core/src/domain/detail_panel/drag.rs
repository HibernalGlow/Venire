//! Match artworkDragPayload. An untrusted preview can never become an
//! original-file request. Unsupported originals export the public link only.
#[derive(Debug, PartialEq)]
pub struct ArtworkExport<'a> {
    pub link: String,
    pub original: Option<&'a str>,
}

pub fn artwork_export<'a>(
    source: &str,
    id: u64,
    novel: bool,
    url: &'a str,
) -> Option<ArtworkExport<'a>> {
    if !source.eq_ignore_ascii_case("pixiv") || id == 0 || novel {
        return None;
    }
    let original = original_filename(url).map(|_| url);
    Some(ArtworkExport {
        link: format!("https://www.pixiv.net/artworks/{id}"),
        original,
    })
}

pub fn original_filename(url: &str) -> Option<&str> {
    let (host, path) = url.strip_prefix("https://")?.split_once('/')?;
    if !host.ends_with(".pximg.net")
        || !host.split('.').all(|part| {
            !part.is_empty() && part.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
        })
    {
        return None;
    }
    let path = path.strip_prefix("img-original/")?;
    let path = path.strip_prefix("img/").unwrap_or(path);
    let (dirs, name) = path.rsplit_once('/').unwrap_or(("", path));
    if !dirs.bytes().all(|b| b.is_ascii_digit() || b == b'/') {
        return None;
    }
    let (stem, ext) = name.rsplit_once('.')?;
    let (id, page) = stem.split_once("_p")?;
    if !matches!(
        ext.to_ascii_lowercase().as_str(),
        "jpg" | "jpeg" | "gif" | "png" | "webp"
    ) || ![id, page]
        .iter()
        .all(|n| !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit()))
    {
        return None;
    }
    Some(name)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn original_is_optional_and_non_artwork_is_excluded() {
        let url = "https://i.pximg.net/img-original/img/2026/12/01/00/00/00/42_p0.jpg";
        assert_eq!(
            artwork_export("Pixiv", 42, false, url).unwrap().original,
            Some(url)
        );
        assert_eq!(artwork_export("pixiv", 42, true, url), None);
        assert_eq!(artwork_export("booru", 42, false, url), None);
        assert_eq!(artwork_export("pixiv", 0, false, url), None);
        for bad in [
            "https://evil.org/img-original/42_p0.jpg",
            "https://i.pximg.net/img-original/../42_p0.jpg",
            "https://i.pximg.net/img-original/42_p0.zip",
            "https://i.pximg.net/img-master/42_p0.jpg",
        ] {
            let plan = artwork_export("pixiv", 42, false, bad).unwrap();
            assert_eq!(plan.original, None);
            assert_eq!(plan.link, "https://www.pixiv.net/artworks/42");
        }
    }
}
