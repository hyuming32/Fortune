using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("命盤工作台")]
[assembly: AssemblyProduct("命盤工作台")]
[assembly: AssemblyVersion("0.4.0.0")]
[assembly: AssemblyFileVersion("0.4.0.0")]

internal sealed class ChartWindow : Form
{
    private readonly string selfTestResult;
    private WebView2 view;
    private Uri chartPage;

    [STAThread]
    private static void Main(string[] args)
    {
        var result = args.Length == 2 && args[0] == "--self-test" ? Path.GetFullPath(args[1]) : null;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new ChartWindow(result));
    }

    private ChartWindow(string result)
    {
        selfTestResult = result;
        Text = "命盤工作台";
        Size = new Size(1100, 770);
        MinimumSize = new Size(460, 450);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(19, 27, 40);
        ShowInTaskbar = result == null;
        Shown += InitializePage;
    }

    private async void InitializePage(object sender, EventArgs e)
    {
        try
        {
            var pagePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "metaphysics-offline.html");
            if (!File.Exists(pagePath))
                throw new FileNotFoundException("請先將 ZIP 完整解壓縮，再從資料夾開啟 Metaphysics.exe。");

            chartPage = new Uri(pagePath);
            var dataFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Fun2young", "Metaphysics", "WebView2");
            var environment = await CoreWebView2Environment.CreateAsync(null, dataFolder);
            view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
            Controls.Add(view);
            await view.EnsureCoreWebView2Async(environment);
            if (IsDisposed) return;

            var core = view.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.NavigationStarting += (s, a) => a.Cancel = !String.Equals(a.Uri, chartPage.AbsoluteUri, StringComparison.Ordinal);
            core.FrameNavigationStarting += (s, a) => a.Cancel = true;
            core.NewWindowRequested += (s, a) => a.Handled = true;
            core.PermissionRequested += (s, a) => a.State = CoreWebView2PermissionState.Deny;
            core.NavigationCompleted += PageLoaded;
            core.Navigate(chartPage.AbsoluteUri);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            ReportFailure("這台電腦需要 Microsoft Edge WebView2 Runtime。請先安裝 Windows x64 版，再重新開啟命盤工作台。");
        }
        catch (Exception error)
        {
            if (!IsDisposed) ReportFailure(error.Message);
        }
    }

    private async void PageLoaded(object sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        if (!e.IsSuccess)
        {
            ReportFailure("離線排盤頁面載入失敗（" + e.WebErrorStatus + "）。");
            return;
        }
        if (selfTestResult == null) return;

        view.CoreWebView2.NavigationCompleted -= PageLoaded;
        try
        {
            using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Metaphysics.SelfTest"))
            using (var reader = new StreamReader(stream))
            {
                var test = await reader.ReadToEndAsync();
                await view.CoreWebView2.ExecuteScriptAsync(
                    "window.metaphysicsTestResult = null; (" + test +
                    ").then(value => window.metaphysicsTestResult = value);");
            }

            var deadline = DateTime.UtcNow.AddSeconds(20);
            while (DateTime.UtcNow < deadline)
            {
                var result = await view.CoreWebView2.ExecuteScriptAsync("window.metaphysicsTestResult");
                if (result != "null")
                {
                    File.WriteAllText(selfTestResult, result);
                    Environment.ExitCode = result == "\"passed\"" ? 0 : 1;
                    Close();
                    return;
                }
                await Task.Delay(100);
            }
            ReportFailure("Windows 桌面測試逾時。");
        }
        catch (Exception error)
        {
            ReportFailure(error.Message);
        }
    }

    private void ReportFailure(string message)
    {
        Environment.ExitCode = 1;
        if (selfTestResult != null)
            File.WriteAllText(selfTestResult, message);
        else
            MessageBox.Show(this, message, "命盤工作台無法開啟", MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }
}
