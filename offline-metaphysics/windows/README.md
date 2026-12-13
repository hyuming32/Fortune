# 命盤工作台 Windows 桌面版

成品是 Windows 10 x64 便攜版。請完整解開 ZIP，再開啟資料夾內的 `Metaphysics.exe`。保留程式旁的 HTML 與 WebView2 DLL。排盤在本機執行。

如果程式提示缺少 WebView2 Runtime，請從 Microsoft 官網選擇 **Evergreen Standalone Installer → x64**，安裝後再開啟程式。下載好的獨立安裝程式也能帶到離線電腦安裝。 [Microsoft WebView2 下載](https://developer.microsoft.com/microsoft-edge/webview2/#download)

## 重建

在 Windows 10 x64 用 Windows PowerShell 執行。準備已打包的離線 HTML，以及從 NuGet 下載並解壓的 `Microsoft.Web.WebView2` SDK 1.0.3405.78。

```powershell
.\build.ps1 -Html C:\build\metaphysics-western-offline.html -Sdk C:\build\WebView2SDK -Output C:\build\Metaphysics-Win10-x64
```

發佈時請將 SDK 的 `LICENSE.txt` 一起放入成品資料夾。自測模式會開啟桌面視窗、執行與 Mac 版相同的排盤自測，並將結果寫入指定檔案。

```powershell
Start-Process C:\build\Metaphysics-Win10-x64\Metaphysics.exe -ArgumentList '--self-test', 'C:\build\result.txt' -Wait
Get-Content C:\build\result.txt
```
