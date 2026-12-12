/// Pure-Rust Gregorian civil calendar and ISO-8601 helpers (zero external crate dependencies).
///
/// Uses Howard Hinnant's proleptic Gregorian calendar algorithms for deterministic,
/// cross-platform day/week/month/quarter/year bucketing across all targets.

pub const MS_PER_SECOND: i64 = 1_000;
pub const SECONDS_PER_DAY: i64 = 86_400;
pub const MS_PER_DAY: i64 = SECONDS_PER_DAY * MS_PER_SECOND;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct CivilDate {
    pub year: i32,
    pub month: u8,
    pub day: u8,
}

impl CivilDate {
    /// Converts epoch milliseconds + local timezone offset (seconds east of UTC)
    /// to a local [CivilDate].
    pub fn from_epoch_ms(epoch_ms: i64, tz_offset_seconds: i32) -> Self {
        let local_ms = epoch_ms.saturating_add(i64::from(tz_offset_seconds) * MS_PER_SECOND);
        let days = local_ms.div_euclid(MS_PER_DAY);
        Self::from_days_since_epoch(days)
    }

    /// Converts days since 1970-01-01 to proleptic Gregorian [CivilDate].
    pub fn from_days_since_epoch(days: i64) -> Self {
        let z = days + 719_468;
        let era = z.div_euclid(146_097);
        let doe = (z - era * 146_097) as u64; // [0, 146096]
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
        let y = (yoe as i64) + era * 400;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
        let mp = (5 * doy + 2) / 153; // [0, 11]
        let d = doy - (153 * mp + 2) / 5 + 1; // [1, 31]
        let m = if mp < 10 { mp + 3 } else { mp - 9 }; // [1, 12]
        let year = (y + if m <= 2 { 1 } else { 0 }) as i32;
        Self {
            year,
            month: m as u8,
            day: d as u8,
        }
    }

    /// Converts this [CivilDate] to days since 1970-01-01.
    pub fn days_since_epoch(self) -> i64 {
        let y = i64::from(self.year) - if self.month <= 2 { 1 } else { 0 };
        let era = y.div_euclid(400);
        let yoe = (y - era * 400) as u64; // [0, 399]
        let m = u64::from(self.month);
        let d = u64::from(self.day);
        let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1; // [0, 365]
        let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy; // [0, 146096]
        era * 146_097 + (doe as i64) - 719_468
    }

    /// Returns midnight (00:00:00 local) as UTC epoch milliseconds for [tz_offset_seconds].
    pub fn local_midnight_epoch_ms(self, tz_offset_seconds: i32) -> i64 {
        self.days_since_epoch()
            .saturating_mul(MS_PER_DAY)
            .saturating_sub(i64::from(tz_offset_seconds) * MS_PER_SECOND)
    }

    /// ISO-8601 weekday: Monday = 1 .. Sunday = 7.
    pub fn iso_weekday(self) -> u8 {
        // 1970-01-01 was Thursday (4).
        ((self.days_since_epoch() + 3).rem_euclid(7) + 1) as u8
    }

    /// Returns `(iso_year, iso_week, monday_date)` according to ISO-8601.
    pub fn iso_week(self) -> (i32, u8, Self) {
        let wd = i64::from(self.iso_weekday());
        let days = self.days_since_epoch();
        let monday = Self::from_days_since_epoch(days - (wd - 1));
        let thursday = Self::from_days_since_epoch(days + (4 - wd));
        let iso_year = thursday.year;
        let jan1 = Self {
            year: iso_year,
            month: 1,
            day: 1,
        };
        let day_of_year = thursday.days_since_epoch() - jan1.days_since_epoch() + 1;
        let week = ((day_of_year - 1) / 7 + 1) as u8;
        (iso_year, week, monday)
    }

    pub fn quarter(self) -> u8 {
        ((self.month - 1) / 3) + 1
    }
}

/// Parses common ISO-8601 / RFC-3339 timestamps (Pixiv, Booru, Pawchive) into UTC epoch ms.
///
/// Supported forms:
/// - `2026-12-11T19:41:09+09:00`
/// - `2026-12-11T10:41:09.123Z`
/// - `2026-12-11 10:41:09` (treated as UTC)
/// - `2026-12-11` (midnight UTC)
pub fn parse_iso8601_to_epoch_ms(raw: &str) -> Option<i64> {
    let s = raw.trim();
    if s.len() < 10 {
        return None;
    }
    let bytes = s.as_bytes();
    if bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    let year: i32 = s[0..4].parse().ok()?;
    let month: u8 = s[5..7].parse().ok()?;
    let day: u8 = s[8..10].parse().ok()?;
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return None;
    }
    let date = CivilDate { year, month, day };
    if s.len() == 10 {
        return Some(date.days_since_epoch() * MS_PER_DAY);
    }

    let sep = bytes[10];
    if sep != b'T' && sep != b't' && sep != b' ' {
        return None;
    }
    let rest = &s[11..];
    if rest.len() < 8 {
        return None;
    }
    let rbytes = rest.as_bytes();
    if rbytes[2] != b':' || rbytes[5] != b':' {
        return None;
    }
    let hour: i64 = rest[0..2].parse().ok()?;
    let minute: i64 = rest[3..5].parse().ok()?;
    let second: i64 = rest[6..8].parse().ok()?;
    if !(0..24).contains(&hour) || !(0..60).contains(&minute) || !(0..=60).contains(&second) {
        return None;
    }

    let mut idx = 8;
    let mut millis: i64 = 0;
    if idx < rbytes.len() && rbytes[idx] == b'.' {
        idx += 1;
        let frac_start = idx;
        while idx < rbytes.len() && rbytes[idx].is_ascii_digit() {
            idx += 1;
        }
        let frac = &rest[frac_start..idx];
        if !frac.is_empty() {
            let mut scaled = 0i64;
            let mut weight = 100i64;
            for b in frac.bytes().take(3) {
                scaled += i64::from(b - b'0') * weight;
                weight /= 10;
            }
            millis = scaled;
        }
    }

    let mut tz_offset_secs: i64 = 0;
    if idx < rbytes.len() {
        let tz = &rest[idx..];
        if tz == "Z" || tz == "z" {
            tz_offset_secs = 0;
        } else if tz.starts_with('+') || tz.starts_with('-') {
            let sign = if tz.starts_with('-') { -1i64 } else { 1i64 };
            let tz_body = &tz[1..];
            let (tz_h, tz_m) = if tz_body.len() == 5 && tz_body.as_bytes()[2] == b':' {
                (
                    tz_body[0..2].parse::<i64>().ok()?,
                    tz_body[3..5].parse::<i64>().ok()?,
                )
            } else if tz_body.len() == 4 {
                (
                    tz_body[0..2].parse::<i64>().ok()?,
                    tz_body[2..4].parse::<i64>().ok()?,
                )
            } else {
                return None;
            };
            tz_offset_secs = sign * (tz_h * 3600 + tz_m * 60);
        } else {
            return None;
        }
    }

    let day_ms = date.days_since_epoch().saturating_mul(MS_PER_DAY);
    let time_ms = ((hour * 3600 + minute * 60 + second) * MS_PER_SECOND) + millis;
    Some(day_ms + time_ms - tz_offset_secs * MS_PER_SECOND)
}
