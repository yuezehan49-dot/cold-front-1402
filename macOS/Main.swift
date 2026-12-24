import AppKit
import CoreGraphics
import WebKit

// The game and its assets are local. No local server, remote site or browser
// account is needed. Native input belongs only to the key game window.
@MainActor
final class GameHost: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate,
  WKScriptMessageHandler, WKScriptMessageHandlerWithReply
{
  var window: NSWindow!
  var view: WKWebView!
  var monitor: Any?
  // AppKit passes otherwise unhandled letter keys to the text input system.
  // Route only physical game controls to the local page, including their key-up.
  private let controls: [UInt16: String] = [
    0:"KeyA", 1:"KeyS", 2:"KeyD", 3:"KeyF", 4:"KeyH", 5:"KeyG", 8:"KeyC", 11:"KeyB",
    12:"KeyQ", 13:"KeyW", 6:"KeyZ", 7:"KeyX", 9:"KeyV", 40:"KeyK", 15:"KeyR", 17:"KeyT", 37:"KeyL", 38:"KeyJ", 46:"KeyM", 45:"KeyN",
    18:"Digit1", 19:"Digit2", 20:"Digit3", 21:"Digit4", 23:"Digit5", 22:"Digit6",
    26:"Digit7", 28:"Digit8", 25:"Digit9", 83:"Numpad1", 84:"Numpad2", 85:"Numpad3",
    123:"ArrowLeft", 124:"ArrowRight", 125:"ArrowDown", 126:"ArrowUp",
    36:"Enter", 49:"Space", 76:"NumpadEnter"
  ]
  private var heldControls = Set<UInt16>()
  var captured = false
  var pendingX: CGFloat = 0
  var pendingY: CGFloat = 0
  var queued = false
  var status: Int32 = 0
  var framePending = false
  var frameTimer: Timer?
  let verifying = CommandLine.arguments.contains("--verify")
  private var verificationSave: String?
  private let saveKey = "northLine17"
  let content = Bundle.main.url(forResource: "Game", withExtension: "html")!

  func applicationDidFinishLaunching(_ notification: Notification) {
    configureMenu()
    let config = WKWebViewConfiguration()
    let controller = config.userContentController
    controller.add(self, name: "gameHost")
    controller.addScriptMessageHandler(self, contentWorld: .page, name: "northSlot")
    config.websiteDataStore = .nonPersistent()
    config.mediaTypesRequiringUserActionForPlayback = []
    if verifying {
      status = 1
      config.preferences.inactiveSchedulingPolicy = .none
      let probe = Bundle.main.url(forResource: "Verify", withExtension: "js")!
      let script = try! String(contentsOf: probe, encoding: .utf8)
      controller.addUserScript(
        WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
      DispatchQueue.main.asyncAfter(deadline: .now() + 100) { [weak self] in
        self?.finishCheck("error: runtime check timed out")
      }
    }
    view = WKWebView(frame: .zero, configuration: config)
    view.navigationDelegate = self
    let frame = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
    let width = verifying ? 800 : min(1560, frame.width * 0.925, (frame.height - 65) * 1.6)
    let size = NSRect(x: 0, y: 0, width: width, height: width / 1.6)
    window = NSWindow(
      contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable],
      backing: .buffered, defer: false)
    window.title = "末日囤货 · 北岸来信"
    window.backgroundColor = .black
    window.collectionBehavior = [.fullScreenPrimary]
    window.contentMinSize = NSSize(width: 800, height: 500)
    window.contentView = view
    window.delegate = self
    window.acceptsMouseMovedEvents = true
    window.center()
    if verifying {
      // WebKit stops requesting animation frames for occluded windows. Drive the
      // same renderer in an offscreen window so verification never claims focus.
      frameTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30, repeats: true) { [weak self] _ in
        MainActor.assumeIsolated {
          guard let self, !self.framePending else { return }
          self.framePending = true
          self.view.evaluateJavaScript("window.verifyFrame?.()") { _, _ in
            self.framePending = false
          }
        }
      }
    } else {
      window.makeKeyAndOrderFront(nil)
      window.makeFirstResponder(view)
      NSApp.activate(ignoringOtherApps: true)
    }
    monitor = NSEvent.addLocalMonitorForEvents(matching: [
      .keyDown, .keyUp, .mouseMoved, .leftMouseDragged, .rightMouseDragged,
    ]) { [weak self] event in
      guard let self, self.window.isKeyWindow, event.window == self.window else { return event }
      if event.type == .keyDown || event.type == .keyUp {
        return self.handleKey(event) ? nil : event
      }
      guard self.captured else { return event }
      self.enqueue(event.deltaX, event.deltaY)
      return nil
    }
    view.loadFileURL(content, allowingReadAccessTo: content)
  }

  private func handleKey(_ event: NSEvent) -> Bool {
    let down = event.type == .keyDown
    let key = event.keyCode
    if down && !event.modifierFlags.intersection([.command,.control,.option]).isEmpty { return false }
    if key == 53 && captured && down {
      pause()
      return true
    }
    if key == 14 && captured { return true } // Retired interaction key
    guard let code = controls[key] else { return false }
    if down {
      // Keep keyboard activation of title and pause buttons.
      if !captured && [36,49,76].contains(key) { return false }
      if event.isARepeat || !heldControls.insert(key).inserted { return true }
    } else if heldControls.remove(key) == nil { return false }
    view.evaluateJavaScript("window.desktopKey?.('\(code)', \(down))")
    return true
  }

  func configureMenu() {
    let menu = NSMenu()
    let appItem = menu.addItem(withTitle: "末日囤货", action: nil, keyEquivalent: "")
    let app = NSMenu(title: "末日囤货")
    app.addItem(withTitle: "隐藏末日囤货", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
    app.addItem(.separator())
    app.addItem(
      withTitle: "退出末日囤货", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    appItem.submenu = app
    let item = menu.addItem(withTitle: "窗口", action: nil, keyEquivalent: "")
    let submenu = NSMenu(title: "窗口")
    let full = submenu.addItem(
      withTitle: "切换全屏", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
    full.keyEquivalentModifierMask = [.control, .command]
    submenu.addItem(
      withTitle: "最小化", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
    submenu.addItem(
      withTitle: "关闭窗口", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    item.submenu = submenu
    NSApp.mainMenu = menu
  }
  func capture() {
    guard !captured, !verifying else { return }
    guard window.isKeyWindow, NSApp.isActive else {
      pause()
      return
    }
    if CGAssociateMouseAndMouseCursorPosition(0) == .success {
      NSCursor.hide()
      captured = true
    } else {
      view.evaluateJavaScript("window.desktopDrag()")
    }
  }
  func releasePointer() {
    heldControls.removeAll()
    guard captured else { return }
    captured = false
    pendingX = 0
    pendingY = 0
    CGAssociateMouseAndMouseCursorPosition(1)
    NSCursor.unhide()
  }
  func enqueue(_ dx: CGFloat, _ dy: CGFloat) {
    pendingX += dx
    pendingY += dy
    guard !queued else { return }
    queued = true
    DispatchQueue.main.async { [weak self] in
      guard let self else { return }
      self.queued = false
      guard self.captured || self.verifying else { return }
      self.view.evaluateJavaScript("window.desktopMove(\(self.pendingX),\(self.pendingY))")
      self.pendingX = 0
      self.pendingY = 0
    }
  }
  func pause() {
    releasePointer()
    view.evaluateJavaScript("window.desktopPause?.()")
  }
  func windowDidResignKey(_ notification: Notification) { if !verifying { pause() } }
  func applicationWillResignActive(_ notification: Notification) { if !verifying { pause() } }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ notification: Notification) {
    releasePointer()
    if let monitor { NSEvent.removeMonitor(monitor) }
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    let valid = action.request.url?.standardizedFileURL == content.standardizedFileURL
    if valid { releasePointer() }
    decisionHandler(valid ? .allow : .cancel)
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    releasePointer()
    if verifying {
      finishCheck("error: WebKit stopped")
      return
    }
    webView.reload()
  }
  func finishCheck(_ result: String) {
    guard verifying else { return }
    frameTimer?.invalidate()
    print(result)
    status = result.hasPrefix("ok:") ? 0 : 1
    NSApp.stop(nil)
    // Wake the AppKit event loop so the verifier returns its process status.
    if let event = NSEvent.otherEvent(
      with: .applicationDefined, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: 0,
      context: nil, subtype: 0, data1: 0, data2: 0)
    {
      NSApp.postEvent(event, atStart: false)
    }
  }
  // A return to the title reloads the document in the same WKWebView. Read
  // the current slot on each request, including after a web process restart.
  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
    replyHandler: @escaping (Any?, String?) -> Void
  ) {
    guard message.frameInfo.isMainFrame, let value = message.body as? String else {
      replyHandler(nil, "Invalid checkpoint request")
      return
    }
    if value == "load" {
      let data = verifying ? verificationSave : UserDefaults.standard.string(forKey: saveKey)
      replyHandler(data ?? "", nil)
    } else if value.hasPrefix("{") && value.utf8.count < 16000 {
      if verifying { verificationSave = value }
      else { UserDefaults.standard.set(value, forKey: saveKey) }
      replyHandler(true, nil)
    } else {
      replyHandler(nil, "Invalid checkpoint data")
    }
  }
  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame, let messageText = message.body as? String else { return }
    switch messageText {
    case "lock": capture()
    case "unlock": releasePointer()
    case "fullScreen": window.toggleFullScreen(nil)
    case "testKey" where verifying:
      // Exercise the native event route without focusing another window.
      for (type, repeated) in [(NSEvent.EventType.keyDown,false),(.keyDown,true),(.keyUp,false)] {
        guard let e = NSEvent.keyEvent(with:type, location:.zero, modifierFlags:[], timestamp:0,
          windowNumber:window.windowNumber, context:nil, characters:"w", charactersIgnoringModifiers:"w",
          isARepeat:repeated, keyCode:13), handleKey(e) else {
          finishCheck("error: key was passed through")
          return
        }
      }
    case "testCola" where verifying: enqueue(-149, 132)
    case "testDoor" where verifying: enqueue(605, -191)
    case "testMonitor" where verifying: enqueue(-642, -27)
    default:
      if verifying && messageText.hasPrefix("step:") {
        print(messageText)
      } else if verifying {
        finishCheck(messageText)
      }
    }
  }
}

@main
struct DesktopGame {
  @MainActor static func main() {
    let game = GameHost()
    let app = NSApplication.shared
    app.setActivationPolicy(game.verifying ? .accessory : .regular)
    app.delegate = game
    app.run()
    exit(game.status)
  }
}
