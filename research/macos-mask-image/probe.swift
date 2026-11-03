import AppKit
import QuartzCore
import CoreImage

// Standalone probe: does CALayer.backgroundFilters work in an AppKit window,
// and can CIMaskedVariableBlur give a one-pass variable (progressive) blur?
// Three panels over a detailed background:
//   left   = control (no filter)
//   middle = CIGaussianBlur (fixed radius)
//   right  = CIMaskedVariableBlur (radius varies with a gradient mask)
// Prints the window number to /tmp/nsh-mask-ev/probe-wid.txt for screencapture -l.

final class PatternView: NSView {
    override var isFlipped: Bool { false }
    override func draw(_ dirty: NSRect) {
        NSGradient(colors: [.systemTeal, .systemIndigo, .systemOrange])?.draw(in: bounds, angle: 32)
        let palette: [NSColor] = [.systemRed, .systemGreen, .systemBlue, .systemYellow, .white, .black, .systemPink, .cyan]
        var i = 0
        var y = 8.0
        while y < bounds.height {
            var x = 8.0
            while x < bounds.width {
                palette[i % palette.count].setFill()
                NSRect(x: x, y: y, width: 30, height: 30).fill()
                i += 1
                x += 38
            }
            y += 38
        }
        let attrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.monospacedSystemFont(ofSize: 22, weight: .heavy),
            .foregroundColor: NSColor.white,
        ]
        for (k, yy) in [250.0, 180.0, 110.0, 40.0].enumerated() {
            "masked variable blur \(k) — ABC 123 xyz".draw(at: NSPoint(x: 16, y: yy), withAttributes: attrs)
        }
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)

let W = 1200.0, H = 380.0
let win = NSWindow(contentRect: NSRect(x: 160, y: 160, width: W, height: H),
                   styleMask: [.titled, .closable], backing: .buffered, defer: false)
win.title = "nsh-blur-probe"
let content = win.contentView!

let pattern = PatternView(frame: content.bounds)
pattern.autoresizingMask = [.width, .height]
content.addSubview(pattern)

func linearMask() -> CIImage {
    let g = CIFilter(name: "CILinearGradient")!
    g.setValue(CIVector(x: 0, y: 0), forKey: "inputPoint0")
    g.setValue(CIVector(x: 0, y: H), forKey: "inputPoint1")
    g.setValue(CIColor(red: 0, green: 0, blue: 0, alpha: 0), forKey: "inputColor0")
    g.setValue(CIColor(red: 1, green: 1, blue: 1, alpha: 1), forKey: "inputColor1")
    return g.outputImage!.cropped(to: CGRect(x: 0, y: 0, width: W, height: H))
}

// A bitmap mask: a vertical grayscale ramp, alpha 1 throughout, so whichever
// channel CIMaskedVariableBlur reads (luminance or alpha) ramps top->bottom.
func bitmapMask() -> CIImage {
    let h = 512, w = 8
    let cs = CGColorSpaceCreateDeviceGray()
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8,
                        bytesPerRow: w, space: cs,
                        bitmapInfo: CGImageAlphaInfo.none.rawValue)!
    for y in 0..<h {
        ctx.setFillColor(gray: CGFloat(y) / CGFloat(h - 1), alpha: 1)
        ctx.fill(CGRect(x: 0, y: y, width: w, height: 1))
    }
    let img = ctx.makeImage()!
    return CIImage(cgImage: img).transformed(by: CGAffineTransform(scaleX: CGFloat(W) / CGFloat(w), y: CGFloat(H) / CGFloat(h)))
}

func gaussian() -> CIFilter {
    let f = CIFilter(name: "CIGaussianBlur")!
    f.setValue(28.0, forKey: "inputRadius")
    return f
}

func maskedVariable() -> CIFilter? {
    guard let f = CIFilter(name: "CIMaskedVariableBlur") else { return nil }
    f.setValue(48.0, forKey: "inputRadius")
    f.setValue(CommandLine.arguments.contains("bitmap") ? bitmapMask() : linearMask(), forKey: "inputMask")
    return f
}

let third = W / 3.0
func panel(_ x: Double, _ filters: [CIFilter]) -> NSView {
    let v = NSView(frame: NSRect(x: x, y: 0, width: third, height: H))
    v.wantsLayer = true
    v.layerUsesCoreImageFilters = true
    v.layer?.backgroundFilters = filters
    // A faint tint so the panel's own area is visible even with no blur.
    v.layer?.masksToBounds = !CommandLine.arguments.contains("nomasks")
    v.layer?.backgroundColor = NSColor(white: 1, alpha: 0.001).cgColor
    content.addSubview(v)
    return v
}

let noPanel = CommandLine.arguments.contains("nopanel")
let one = CommandLine.arguments.contains("one") || CommandLine.arguments.contains("onegauss")
if one {
    // One full-window overlay carrying a single backdrop filter.
    let v = NSView(frame: content.bounds)
    v.wantsLayer = true
    v.layerUsesCoreImageFilters = true
    v.layer?.masksToBounds = !CommandLine.arguments.contains("nomasks")
    v.layer?.backgroundColor = NSColor(white: 1, alpha: 0.001).cgColor
    v.layer?.backgroundFilters = CommandLine.arguments.contains("onegauss") ? [gaussian()] : [maskedVariable() ?? gaussian()]
    content.addSubview(v)
} else if CommandLine.arguments.contains("half") {
    // A filter over the RIGHT HALF only: does it stay local to its layer?
    let v = NSView(frame: NSRect(x: W / 2, y: 0, width: W / 2, height: H))
    v.wantsLayer = true
    v.layerUsesCoreImageFilters = true
    v.layer?.masksToBounds = !CommandLine.arguments.contains("nomasks")
    v.layer?.backgroundColor = NSColor(white: 1, alpha: 0.001).cgColor
    v.layer?.backgroundFilters = [gaussian()]
    content.addSubview(v)
} else if CommandLine.arguments.contains("strip") {
    // A localized "curtain": a top strip with a masked variable blur, like a
    // progressive blur under a header. The rest of the window must stay crisp.
    let stripH = 150.0
    let v = NSView(frame: NSRect(x: 0, y: H - stripH, width: W, height: stripH))
    v.wantsLayer = true
    v.layerUsesCoreImageFilters = true
    v.layer?.masksToBounds = true
    v.layer?.backgroundColor = NSColor(white: 1, alpha: 0.001).cgColor
    let f = CIFilter(name: "CIMaskedVariableBlur")!
    f.setValue(48.0, forKey: "inputRadius")
    let g = CIFilter(name: "CILinearGradient")!
    if CommandLine.arguments.contains("layerspace") {
        // Mask in the layer's own bounds (0..stripH), not window space.
        g.setValue(CIVector(x: 0, y: 0), forKey: "inputPoint0")
        g.setValue(CIVector(x: 0, y: stripH), forKey: "inputPoint1")
    } else {
        g.setValue(CIVector(x: 0, y: H - stripH), forKey: "inputPoint0")
        g.setValue(CIVector(x: 0, y: H), forKey: "inputPoint1")
    }
    if CommandLine.arguments.contains("rev") {
        g.setValue(CIColor(red: 0, green: 0, blue: 0, alpha: 1), forKey: "inputColor0")
        g.setValue(CIColor(red: 1, green: 1, blue: 1, alpha: 1), forKey: "inputColor1")
    } else {
        g.setValue(CIColor(red: 1, green: 1, blue: 1, alpha: 1), forKey: "inputColor0")
        g.setValue(CIColor(red: 0, green: 0, blue: 0, alpha: 1), forKey: "inputColor1")
    }
    f.setValue(g.outputImage!.cropped(to: CGRect(x: 0, y: H - stripH, width: W, height: stripH)), forKey: "inputMask")
    v.layer?.backgroundFilters = [f]
    content.addSubview(v)
} else if CommandLine.arguments.contains("zeros") {
    // One full-window overlay with an EMPTY filter array: isolates whether the
    // mere presence of a filtered layer (or layerUsesCoreImageFilters) blurs.
    let v = NSView(frame: content.bounds)
    v.wantsLayer = true
    v.layerUsesCoreImageFilters = true
    v.layer?.masksToBounds = !CommandLine.arguments.contains("nomasks")
    v.layer?.backgroundColor = NSColor(white: 1, alpha: 0.001).cgColor
    v.layer?.backgroundFilters = []
    content.addSubview(v)
} else if !noPanel {
    _ = panel(0, [])                 // control
    _ = panel(third, [gaussian()])   // fixed gaussian
    if let mv = maskedVariable() { _ = panel(third * 2, [mv]) } else { _ = panel(third * 2, []) }
}

// Labels on top (crisp): they mark which third is which.
func label(_ x: Double, _ text: String) {
    let t = NSTextField(labelWithString: text)
    t.font = .boldSystemFont(ofSize: 13)
    t.textColor = .white
    t.drawsBackground = true
    t.backgroundColor = NSColor(white: 0, alpha: 0.55)
    t.sizeToFit()
    t.setFrameOrigin(NSPoint(x: x + 10, y: H - 26))
    content.addSubview(t)
}
let zeros = CommandLine.arguments.contains("zeros")
let half = CommandLine.arguments.contains("half")
let strip = CommandLine.arguments.contains("strip")
if strip {
    label(0, "TOP 150pt strip: CIMaskedVariableBlur r=48 (mask opaque top -> clear bottom)")
} else if half {
    label(0, "LEFT HALF: no layer")
    label(W / 2, "RIGHT HALF: CIGaussianBlur r=28")
} else if zeros {
    label(0, "ONE full-window layer, EMPTY backgroundFilters")
} else if one {
    let t = CommandLine.arguments.contains("onegauss")
        ? "ONE full-window CIGaussianBlur r=28"
        : (CommandLine.arguments.contains("bitmap") ? "ONE CIMaskedVariableBlur r=48 + bitmap ramp mask" : "ONE full-window CIMaskedVariableBlur r=48 + gradient mask")
    label(0, t)
} else {
    label(0, "CONTROL (no filter)")
    label(third, "CIGaussianBlur r=28")
    label(third * 2, "CIMaskedVariableBlur r=48")
}

win.makeKeyAndOrderFront(nil)
app.activate(ignoringOtherApps: true)
DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
    let num = win.windowNumber
    try? "\(num)".write(toFile: "/tmp/nsh-mask-ev/probe-wid.txt", atomically: true, encoding: .utf8)
    FileHandle.standardError.write("probe window number \(num)\n".data(using: .utf8)!)
}
app.run()
