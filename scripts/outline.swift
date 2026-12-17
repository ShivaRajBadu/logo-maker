// Shape one wordmark with macOS CoreText and write editable SVG paths to stdout.
// Reject font substitutions and missing outlines so the design cannot silently change.
import CoreText
import Foundation

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("outline: \(message)\n".utf8))
    exit(1)
}

func pathData(_ path: CGPath) -> String {
    var data = ""
    path.applyWithBlock { pointer in
        let e = pointer.pointee
        func point(_ i: Int) -> String {
            let p = e.points[i]
            return String(format: "%.3f %.3f", p.x, p.y)
        }
        switch e.type {
        case .moveToPoint: data += "M\(point(0))"
        case .addLineToPoint: data += "L\(point(0))"
        case .addQuadCurveToPoint: data += "Q\(point(0)) \(point(1))"
        case .addCurveToPoint: data += "C\(point(0)) \(point(1)) \(point(2))"
        case .closeSubpath: data += "Z"
        @unknown default: fail("Unsupported path segment.")
        }
    }
    return data
}

guard CommandLine.arguments.count == 3 else {
    fail("Usage: swift outline.swift 'PostScriptFontName' 'Brand name' > wordmark.svg")
}
let name = CommandLine.arguments[1]
let text = CommandLine.arguments[2]
guard !text.isEmpty, !text.unicodeScalars.contains(where: {
    $0.value < 32 || $0.value == 0xFFFE || $0.value == 0xFFFF || CharacterSet.newlines.contains($0)
}) else { fail("Use a single nonempty line of printable text.") }

let font = CTFontCreateWithName(name as CFString, 256, nil)
guard CTFontCopyPostScriptName(font) as String == name else {
    fail("Font unavailable. Specify the exact PostScript name of an installed font.")
}

let key = NSAttributedString.Key(kCTFontAttributeName as String)
let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: [key: font]))
// CoreText reports UTF-16 offsets. A shaped glyph can span multiple characters.
let spacing = text.unicodeScalars.flatMap { scalar in
    Array(repeating: scalar.properties.isWhitespace || scalar.properties.isDefaultIgnorableCodePoint,
          count: scalar.utf16.count)
}
var paths: [String] = []
var bounds = CGRect.null
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
    let face = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName] as! CTFont
    let count = CTRunGetGlyphCount(run)
    let range = CFRange(location: 0, length: count)
    var glyphs = [CGGlyph](repeating: 0, count: count)
    var positions = [CGPoint](repeating: .zero, count: count)
    var indices = [CFIndex](repeating: 0, count: count)
    CTRunGetGlyphs(run, range, &glyphs)
    CTRunGetPositions(run, range, &positions)
    CTRunGetStringIndices(run, range, &indices)

    for i in glyphs.indices {
        let offset = indices[i]
        guard spacing.indices.contains(offset) else { fail("Unmapped glyph in the shaped line.") }
        if spacing[offset] { continue }
        guard CTFontCopyPostScriptName(face) as String == name else {
            fail("Font fallback at UTF-16 offset \(offset). Choose a font covering the whole name.")
        }
        // CoreText measures upward from the baseline. SVG measures downward.
        let p = positions[i]
        var matrix = CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: p.x, ty: -p.y)
        guard glyphs[i] != 0, let path = CTFontCreatePathForGlyph(face, glyphs[i], &matrix),
              !path.isEmpty else { fail("Missing outline at UTF-16 offset \(offset).") }
        bounds = bounds.union(path.boundingBoxOfPath)
        paths.append("    <path d=\"\(pathData(path))\"/>")
    }
}
guard !bounds.isEmpty else { fail("No visible outlines found.") }

let pad = ceil(bounds.height * 0.06)
let box = bounds.insetBy(dx: -pad, dy: -pad).integral
let title = text.replacingOccurrences(of: "&", with: "&amp;")
    .replacingOccurrences(of: "<", with: "&lt;").replacingOccurrences(of: ">", with: "&gt;")
print("""
<svg xmlns="http://www.w3.org/2000/svg" width="\(Int(box.width))" height="\(Int(box.height))" viewBox="\(Int(box.minX)) \(Int(box.minY)) \(Int(box.width)) \(Int(box.height))">
  <title>\(title)</title>
  <g fill="#161616">
\(paths.joined(separator: "\n"))
  </g>
</svg>
""")
