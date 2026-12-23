//! Generator-only 512px manga colorization. The host supplies an ORT session.
pub const SIDE: usize = 512;

/// Normalized grayscale NCHW input. Lab conversion is reserved for output fusion.
pub fn prepare(source: &image::RgbImage) -> Vec<f32> {
    let gray = image::imageops::grayscale(source);
    image::imageops::resize(
        &gray,
        SIDE as u32,
        SIDE as u32,
        image::imageops::FilterType::Triangle,
    )
    .into_raw()
    .into_iter()
    .map(|v| v as f32 / 255.0)
    .collect()
}

pub fn decode(predicted: &[f32], size: (u32, u32)) -> Option<image::RgbImage> {
    let plane = SIDE * SIDE;
    if predicted.len() != 3 * plane || predicted.iter().any(|v| !v.is_finite()) {
        return None;
    }
    let rgb = image::RgbImage::from_fn(SIDE as u32, SIDE as u32, |x, y| {
        let i = y as usize * SIDE + x as usize;
        image::Rgb([
            unit_f32_to_u8(predicted[i]),
            unit_f32_to_u8(predicted[plane + i]),
            unit_f32_to_u8(predicted[2 * plane + i]),
        ])
    });
    Some(image::imageops::resize(
        &rgb,
        size.0,
        size.1,
        image::imageops::FilterType::CatmullRom,
    ))
}

fn unit_f32_to_u8(value: f32) -> u8 {
    (value.clamp(0.0, 1.0) * 255.0).round() as u8
}

pub fn fuse_lab_color(
    source_rgb: [u8; 3],
    model_rgb: [u8; 3],
    chroma_weight: f32,
    model_luminance_weight: f32,
) -> image::Rgb<u8> {
    let source_lab = srgb_to_lab(source_rgb);
    let model_lab = srgb_to_lab(model_rgb);
    let chroma_weight = chroma_weight.clamp(0.0, 1.0);
    let model_luminance_weight = model_luminance_weight.clamp(0.0, 0.25);
    let l = source_lab[0] * (1.0 - model_luminance_weight) + model_lab[0] * model_luminance_weight;
    let a = source_lab[1] * (1.0 - chroma_weight) + model_lab[1] * chroma_weight;
    let b = source_lab[2] * (1.0 - chroma_weight) + model_lab[2] * chroma_weight;
    image::Rgb(lab_to_srgb([l, a, b]))
}

fn srgb_to_lab(rgb: [u8; 3]) -> [f32; 3] {
    fn linear(value: u8) -> f32 {
        let x = value as f32 / 255.0;
        if x <= 0.04045 {
            x / 12.92
        } else {
            ((x + 0.055) / 1.055).powf(2.4)
        }
    }
    let r = linear(rgb[0]);
    let g = linear(rgb[1]);
    let b = linear(rgb[2]);
    let x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
    let y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b;
    let z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883;
    let f = |t: f32| {
        if t > 216.0 / 24389.0 {
            t.cbrt()
        } else {
            (24389.0 / 27.0 * t + 16.0) / 116.0
        }
    };
    let fx = f(x);
    let fy = f(y);
    let fz = f(z);
    [116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)]
}

fn lab_to_srgb(lab: [f32; 3]) -> [u8; 3] {
    let fy = (lab[0] + 16.0) / 116.0;
    let fx = fy + lab[1] / 500.0;
    let fz = fy - lab[2] / 200.0;
    let inv = |t: f32| {
        let cube = t * t * t;
        if cube > 216.0 / 24389.0 {
            cube
        } else {
            (116.0 * t - 16.0) / (24389.0 / 27.0)
        }
    };
    let x = 0.95047 * inv(fx);
    let y = inv(fy);
    let z = 1.08883 * inv(fz);
    let encode = |v: f32| {
        let linear = v.clamp(0.0, 1.0);
        let srgb = if linear <= 0.0031308 {
            12.92 * linear
        } else {
            1.055 * linear.powf(1.0 / 2.4) - 0.055
        };
        unit_f32_to_u8(srgb)
    };
    [
        encode(3.2404542 * x - 1.5371385 * y - 0.4985314 * z),
        encode(-0.9692660 * x + 1.8760108 * y + 0.0415560 * z),
        encode(0.0556434 * x - 0.2040259 * y + 1.0572252 * z),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn tensor_contract() {
        let input = prepare(&image::RgbImage::from_pixel(3, 6, image::Rgb([255; 3])));
        assert_eq!(input.len(), SIDE * SIDE);
        assert!(input.iter().all(|v| *v == 1.0));
        let mut prediction = vec![0.; 3 * SIDE * SIDE];
        prediction[..SIDE * SIDE].fill(1.);
        let result = decode(&prediction, (8, 15)).unwrap();
        assert_eq!(result.dimensions(), (8, 15));
        assert_eq!(result.get_pixel(1, 1).0, [255, 0, 0]);
        assert!(decode(&[], (1, 1)).is_none());
    }
    #[test]
    fn lab_fusion_zero_weight_preserves_source_neutral_pixels() {
        for value in [0, 32, 127, 224, 255] {
            let output = fuse_lab_color([value; 3], [24, 110, 220], 0.0, 0.0);
            for channel in output.0 {
                assert!(channel.abs_diff(value) <= 1, "{value} became {channel}");
            }
        }
    }

    #[test]
    fn lab_fusion_weights_are_clamped_and_luminance_is_bounded() {
        let source = [128, 128, 128];
        let model = [30, 100, 230];
        let full_weight = fuse_lab_color(source, model, 1.0, 0.0);
        let over_weight = fuse_lab_color(source, model, 4.0, 0.0);
        assert_eq!(full_weight, over_weight);

        let default_l = fuse_lab_color(source, model, 1.0, 0.0);
        let large_l = fuse_lab_color(source, model, 1.0, 9.0);
        let delta = default_l
            .0
            .iter()
            .zip(large_l.0)
            .map(|(a, b)| a.abs_diff(b))
            .max()
            .unwrap();
        assert!(delta <= 64, "luminance weight escaped clamp: delta={delta}");
    }
}
