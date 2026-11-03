import CoreGraphics
import Foundation
// Usage: window-id.swift <owner-substring> [pid] — prints the largest layer-0 window.
let owner = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "nsh-macos-host"
let pid = CommandLine.arguments.count > 2 ? Int32(CommandLine.arguments[2]) : nil
guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { exit(1) }
var best: (Int, Double) = (0, 0)
for w in list {
    let name = (w[kCGWindowOwnerName as String] as? String) ?? ""
    let layer = (w[kCGWindowLayer as String] as? Int) ?? 0
    let wpid = (w[kCGWindowOwnerPID as String] as? Int32) ?? 0
    guard name.contains(owner), layer == 0, (pid == nil || wpid == pid!), let num = w[kCGWindowNumber as String] as? Int else { continue }
    let b = (w[kCGWindowBounds as String] as? [String: Any]) ?? [:]
    let width = (b["Width"] as? Double) ?? 0
    let height = (b["Height"] as? Double) ?? 0
    let area = width * height
    if area > best.1 { best = (num, area) }
}
if best.0 > 0 { print(best.0); exit(0) }
exit(2)
