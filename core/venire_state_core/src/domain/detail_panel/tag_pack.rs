//! Flutter ptilo_detail_tag_auto_pack.dart. Only measured widths cross the
//! boundary. The result references the original sections by index.
use serde::{Deserialize, Serialize};

const DIVIDER: f64 = 17.0;
const GAP: f64 = 6.0;

#[derive(Debug, Deserialize)]
pub struct Input {
    width: f64,
    selectable: bool,
    items: Vec<Item>,
}

#[derive(Debug, Deserialize)]
struct Item {
    header: f64,
    chips: Vec<f64>,
}

#[derive(Debug, Serialize)]
pub struct Column {
    indices: Vec<usize>,
    width: f64,
    #[serde(skip)]
    height: f64,
    #[serde(skip)]
    desired: f64,
}

impl Item {
    fn minimum(&self, width: f64) -> f64 {
        self.chips
            .iter()
            .copied()
            .fold(self.header, f64::max)
            .min(width)
    }

    fn natural(&self, width: f64) -> f64 {
        let gap = self.chips.len().saturating_sub(1) as f64 * GAP;
        self.header
            .max(self.chips.iter().sum::<f64>() + gap)
            .min(width)
    }

    fn wrap(&self, width: f64) -> (usize, f64) {
        let mut widest = self.header.min(width);
        let mut line = 0.0;
        let mut lines = 0;
        for chip in &self.chips {
            let chip = chip.clamp(1.0, width);
            if line == 0.0 || line + GAP + chip > width + 0.5 {
                lines += 1;
                line = chip;
            } else {
                line += GAP + chip;
            }
            widest = widest.max(line);
        }
        (lines, widest)
    }

    fn compact(&self, width: f64) -> f64 {
        let (lines, widest) = self.wrap(width);
        let base = if lines <= 1 {
            self.natural(width)
        } else {
            widest + 2.0
        };
        base.clamp(self.minimum(width), width)
    }
}

fn used(cols: &[Column]) -> f64 {
    cols.iter().map(|c| c.width).sum::<f64>() + DIVIDER * cols.len().saturating_sub(1) as f64
}

fn distribute(cols: &mut [Column], width: f64) {
    if cols.len() == 1 {
        cols[0].width = width;
        return;
    }
    let slack = width - used(cols);
    let need = cols
        .iter()
        .map(|c| (c.desired - c.width).max(0.0))
        .sum::<f64>();
    if slack > 0.5 && need > 0.5 {
        for col in cols.iter_mut() {
            col.width += slack.min(need) * (col.desired - col.width).max(0.0) / need;
        }
    }
    let slack = width - used(cols);
    if slack > 0.5 {
        let sum = cols.iter().map(|c| c.width).sum::<f64>();
        for col in cols {
            col.width += slack * col.width / sum;
        }
    }
}

impl Input {
    pub fn plan(self) -> Option<Vec<Vec<Column>>> {
        let Self {
            width,
            selectable,
            items,
        } = self;
        if !(1.0..=65536.0).contains(&width)
            || items.len() > 1024
            || items.iter().map(|i| i.chips.len()).sum::<usize>() > 1024
            || items
                .iter()
                .any(|i| i.header < 1.0 || i.chips.iter().any(|w| *w < 1.0))
        {
            return None;
        }
        let chip_height = if selectable { 40.0 } else { 30.0 };
        let height =
            |lines: usize| 23.0 + lines as f64 * chip_height + lines.saturating_sub(1) as f64 * GAP;
        let mut bands = Vec::new();
        let mut pending: Vec<_> = (0..items.len()).collect();
        while !pending.is_empty() {
            let anchor = pending.remove(0);
            let item = &items[anchor];
            let w = item.compact(width);
            let mut cols = vec![Column {
                indices: vec![anchor],
                width: w,
                height: height(item.wrap(w).0),
                desired: item.natural(width),
            }];
            // Fit up to three more columns. Preserve source order in a tie.
            while width >= 180.0 && cols.len() < 4 {
                let room = width - used(&cols) - DIVIDER;
                if room < 56.0 {
                    break;
                }
                let tallest = cols.iter().map(|c| c.height).fold(0.0, f64::max);
                let mut best = None;
                let mut score = f64::NEG_INFINITY;
                for (pos, &idx) in pending.iter().take(6).enumerate() {
                    let item = &items[idx];
                    if item.minimum(width) > room + 0.5 {
                        continue;
                    }
                    let fit = item.wrap(room).0;
                    let extra = fit.saturating_sub(item.wrap(width).0);
                    if extra >= 2 && height(fit) > tallest + 12.0 {
                        continue;
                    }
                    let w = item.compact(room);
                    let h = height(item.wrap(w).0);
                    let value = w / room * 1.4
                        - (h - tallest).abs() / 120.0 * 0.45
                        - pos as f64 * 0.12
                        - extra as f64 * 0.35;
                    if value > score {
                        score = value;
                        best = Some((
                            pos,
                            Column {
                                indices: vec![idx],
                                width: w,
                                height: h,
                                desired: item.natural(width),
                            },
                        ));
                    }
                }
                let Some((pos, col)) = best else { break };
                pending.remove(pos);
                cols.push(col);
            }
            // Fill unused vertical space in the shortest column first.
            while cols.len() >= 2 && !pending.is_empty() {
                let tallest = cols.iter().map(|c| c.height).fold(0.0, f64::max);
                let room = (width - used(&cols)).max(0.0);
                let short = cols
                    .iter_mut()
                    .min_by(|a, b| a.height.total_cmp(&b.height))?;
                if tallest - short.height < 28.0 {
                    break;
                }
                let limit = short.width + room;
                let mut best = None;
                let mut score = f64::NEG_INFINITY;
                for (pos, &idx) in pending.iter().take(6).enumerate() {
                    let item = &items[idx];
                    if item.minimum(width) > limit + 0.5 {
                        continue;
                    }
                    let w = short.width.max(item.compact(limit));
                    let h = short.height + 14.0 + height(item.wrap(w).0);
                    if h > tallest + chip_height * 0.75 {
                        continue;
                    }
                    let value = 1.0 - (tallest - h).abs() / 100.0 * 0.5 - pos as f64 * 0.1;
                    if value > score {
                        score = value;
                        best = Some((pos, w, h));
                    }
                }
                let Some((pos, w, h)) = best else { break };
                let idx = pending.remove(pos);
                short.indices.push(idx);
                short.width = w;
                short.desired = short.desired.max(items[idx].natural(width));
                short.height = h;
            }
            distribute(&mut cols, width);
            bands.push(cols);
        }
        Some(bands)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn plan(width: f64, selectable: bool, cases: &[(f64, &[f64])]) -> Vec<Vec<Column>> {
        Input {
            width,
            selectable,
            items: cases
                .iter()
                .map(|&(header, chips)| Item {
                    header,
                    chips: chips.to_vec(),
                })
                .collect(),
        }
        .plan()
        .unwrap()
    }

    // Fixtures from ptilo_detail_auto_pack_and_follow_test.dart.
    #[test]
    fn flutter_residual_width_and_lookahead() {
        let a = (52., &[95., 118., 205.][..]);
        for (items, second) in [
            ([a, (50., &[74.][..]), (50., &[98., 102.][..])], 1),
            ([a, (50., &[110., 112.][..]), (50., &[72.][..])], 2),
        ] {
            let bands = plan(330., false, &items);
            assert_eq!(bands.len(), 2);
            assert_eq!(bands[0].len(), 2);
            assert_eq!(bands[0][0].indices, [0]);
            assert_eq!(bands[0][1].indices, [second]);
            assert_eq!(bands[1][0].indices, [3 - second]);
        }
    }

    #[test]
    fn flutter_short_column_stacks_two_sections() {
        let bands = plan(
            330.,
            false,
            &[
                (54., &[195., 190., 188., 185.]),
                (50., &[72.]),
                (54., &[76.]),
            ],
        );
        assert_eq!(bands.len(), 1);
        assert_eq!(bands[0].len(), 2);
        assert_eq!(bands[0][1].indices, [1, 2]);
    }

    #[test]
    fn no_overflow_or_missing_sections_on_resize() {
        for n in 1..=4096 {
            let w = n as f64 / 4.0 + 1.0;
            for selectable in [true, false] {
                let bands = plan(
                    w,
                    selectable,
                    &[
                        (60., &[90., 110., 180.]),
                        (50., &[68.]),
                        (58., &[84., 72.]),
                        (52., &[65.]),
                    ],
                );
                let mut all = vec![];
                for cols in bands {
                    assert!((used(&cols) - w).abs() <= 0.501);
                    if w < 180. {
                        assert_eq!(cols.len(), 1);
                    }
                    for c in cols {
                        all.extend(c.indices);
                    }
                }
                all.sort_unstable();
                assert_eq!(all, [0, 1, 2, 3]);
            }
        }
    }
}
