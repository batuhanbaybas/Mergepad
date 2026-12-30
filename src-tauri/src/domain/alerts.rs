//! When a desktop alert may appear. The inbox records everything either way.
use serde::{Deserialize, Serialize};

const DAY: i64 = 24 * 60;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AlertSettings {
    pub enabled: bool,
    pub quiet: bool,
    /// Minutes after local midnight.
    pub quiet_from: u16,
    pub quiet_to: u16,
    /// Minutes east of UTC, supplied by the screen.
    pub utc_offset: i16,
}

impl Default for AlertSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            quiet: false,
            quiet_from: 22 * 60,
            quiet_to: 8 * 60,
            utc_offset: 0,
        }
    }
}

impl AlertSettings {
    pub fn is_valid(&self) -> bool {
        i64::from(self.quiet_from) < DAY
            && i64::from(self.quiet_to) < DAY
            && self.utc_offset.unsigned_abs() <= 14 * 60
    }

    /// `now` is Unix seconds. A range may run past midnight; an empty one
    /// (same start and end) silences nothing.
    pub fn allows(&self, now: u64) -> bool {
        if !self.enabled {
            return false;
        }
        if !self.quiet {
            return true;
        }
        let local = ((now / 60) as i64 + i64::from(self.utc_offset)).rem_euclid(DAY);
        let (from, to) = (i64::from(self.quiet_from), i64::from(self.quiet_to));
        let quiet = if from <= to {
            local >= from && local < to
        } else {
            local >= from || local < to
        };
        !quiet
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const HOUR: u64 = 3600;

    #[test]
    fn stays_silent_across_midnight_in_local_time() {
        let settings = AlertSettings {
            quiet: true,
            utc_offset: 180,
            ..AlertSettings::default()
        };
        // 20:00 UTC is 23:00 local; 06:00 UTC is 09:00 local.
        assert!(!settings.allows(20 * HOUR));
        assert!(!settings.allows(4 * HOUR));
        assert!(settings.allows(6 * HOUR));
    }

    #[test]
    fn can_be_switched_off() {
        let off = AlertSettings {
            enabled: false,
            ..AlertSettings::default()
        };
        assert!(!off.allows(12 * HOUR));
        assert!(AlertSettings::default().allows(23 * HOUR));
    }
}
