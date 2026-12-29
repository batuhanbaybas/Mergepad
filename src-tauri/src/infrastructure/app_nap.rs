//! macOS slows the timers and requests of an app nobody is looking at, which
//! would delay notifications exactly when they are wanted.
use objc2_foundation::{NSActivityOptions, NSProcessInfo, ns_string};

/// Opts out for as long as the app runs. The machine may still sleep.
pub fn prevent() {
    let activity = NSProcessInfo::processInfo().beginActivityWithOptions_reason(
        NSActivityOptions::UserInitiatedAllowingIdleSystemSleep,
        ns_string!("Checking for pull request activity"),
    );
    // Ending the activity would let the throttling back in.
    std::mem::forget(activity);
}
