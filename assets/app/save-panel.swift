import AppKit
import UniformTypeIdentifiers
final class SaveDelegate: NSObject, NSApplicationDelegate {
 func applicationDidFinishLaunching(_ notification: Notification) {
  NSApp.activate(ignoringOtherApps: true)
  let panel = NSSavePanel()
  panel.title = "保存每日诗笺"
  panel.nameFieldStringValue = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "每日诗笺.png"
  panel.allowedContentTypes = [.png]
  panel.canCreateDirectories = true
  let resultFile = CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : ""
  let result = panel.runModal() == .OK ? (panel.url?.path ?? "") : ""
  if !resultFile.isEmpty { try? result.write(toFile:resultFile, atomically:true, encoding:.utf8) }
  NSApp.terminate(nil)
 }
}
let app = NSApplication.shared
let delegate = SaveDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
