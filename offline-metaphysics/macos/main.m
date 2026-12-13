#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface MetaphysicsApp : NSObject <NSApplicationDelegate, WKNavigationDelegate>
@property(nonatomic, strong) NSWindow *window;
@property(nonatomic, strong) NSURL *startPage;
@property(nonatomic) BOOL selfTest;
@end

@implementation MetaphysicsApp

- (void)fail:(NSString *)reason {
    if (self.selfTest) {
        fprintf(stderr, "%s\n", reason.UTF8String);
        exit(EXIT_FAILURE);
    }
    NSAlert *alert = [[NSAlert alloc] init];
    alert.alertStyle = NSAlertStyleCritical;
    alert.messageText = @"命盤工作台無法開啟";
    alert.informativeText = reason;
    [alert runModal];
    [NSApp terminate:nil];
}

- (void)installMenus {
    NSMenu *menu = [[NSMenu alloc] init];
    NSMenuItem *appItem = [[NSMenuItem alloc] init];
    NSMenu *app = [[NSMenu alloc] initWithTitle:@"命盤工作台"];
    [app addItemWithTitle:@"關於命盤工作台" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [app addItem:[NSMenuItem separatorItem]];
    [app addItemWithTitle:@"結束命盤工作台" action:@selector(terminate:) keyEquivalent:@"q"];
    appItem.submenu = app;
    [menu addItem:appItem];

    NSMenuItem *editItem = [[NSMenuItem alloc] init];
    NSMenu *edit = [[NSMenu alloc] initWithTitle:@"編輯"];
    [edit addItemWithTitle:@"剪下" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"複製" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"貼上" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"全選" action:@selector(selectAll:) keyEquivalent:@"a"];
    editItem.submenu = edit;
    [menu addItem:editItem];

    NSMenuItem *windowItem = [[NSMenuItem alloc] init];
    NSMenu *windowMenu = [[NSMenu alloc] initWithTitle:@"視窗"];
    [windowMenu addItemWithTitle:@"關閉視窗" action:@selector(performClose:) keyEquivalent:@"w"];
    [windowMenu addItemWithTitle:@"縮到最小" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    windowItem.submenu = windowMenu;
    [menu addItem:windowItem];
    NSApp.windowsMenu = windowMenu;
    NSApp.mainMenu = menu;
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    self.startPage = [NSBundle.mainBundle URLForResource:@"metaphysics-offline" withExtension:@"html"];
    if (!self.startPage) {
        [self fail:@"找不到 App 內的離線排盤頁面。"];
        return;
    }
    WKWebViewConfiguration *configuration = [[WKWebViewConfiguration alloc] init];
    configuration.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
    WKWebView *webView = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:configuration];
    webView.navigationDelegate = self;
    self.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 1100, 770)
                                           styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                                                     NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
                                             backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"命盤工作台";
    self.window.minSize = NSMakeSize(460, 450);
    self.window.releasedWhenClosed = NO;
    self.window.backgroundColor = [NSColor colorWithSRGBRed:19.0/255 green:27.0/255 blue:40.0/255 alpha:1];
    self.window.contentView = webView;
    [self.window center];
    [self installMenus];
    if (self.selfTest) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 20 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
            [self fail:@"WebKit 測試逾時。"];
        });
    } else {
        [self.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
    }
    [webView loadFileURL:self.startPage allowingReadAccessToURL:self.startPage];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return YES;
}

- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
    NSURL *target = action.request.URL;
    BOOL local = target.isFileURL && action.targetFrame.isMainFrame &&
        [target.standardizedURL isEqual:self.startPage.standardizedURL];
    decisionHandler(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)webView:(WKWebView *)webView didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    [self fail:error.localizedDescription];
}

- (void)webView:(WKWebView *)webView didFailNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    [self fail:error.localizedDescription];
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    [self fail:@"命盤頁面已停止，請重新開啟 App。"];
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (!self.selfTest) return;
    NSURL *scriptURL = [NSBundle.mainBundle URLForResource:@"self-test" withExtension:@"js"];
    NSError *loadError = nil;
    NSString *script = scriptURL ? [NSString stringWithContentsOfURL:scriptURL encoding:NSUTF8StringEncoding error:&loadError] : nil;
    if (!script) {
        [self fail:loadError.localizedDescription ?: @"找不到測試程式。"];
        return;
    }
    NSString *testBody = [NSString stringWithFormat:@"return await (%@);", script];
    [webView callAsyncJavaScript:testBody arguments:@{} inFrame:nil
                 inContentWorld:WKContentWorld.pageWorld completionHandler:^(id answer, NSError *error) {
        if (error) [self fail:error.localizedDescription];
        else if (![answer isEqual:@"passed"]) [self fail:answer ?: @"測試沒有傳回有效結果。"];
        else {
            puts("macOS self-test passed: WebKit, three charts, dynamic readings, synchronized timeline, unknown time, no network resources.");
            exit(EXIT_SUCCESS);
        }
    }];
}
@end

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        MetaphysicsApp *delegate = [[MetaphysicsApp alloc] init];
        delegate.selfTest = [NSProcessInfo.processInfo.arguments containsObject:@"--self-test"];
        [app setActivationPolicy:delegate.selfTest ? NSApplicationActivationPolicyProhibited : NSApplicationActivationPolicyRegular];
        app.delegate = delegate;
        [app run];
    }
    return 0;
}
