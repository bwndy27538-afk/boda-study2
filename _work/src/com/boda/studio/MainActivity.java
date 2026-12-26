package com.boda.studio;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_PICK = 4411;
    private final String HOME = new String(Base64.decode("aHR0cHM6Ly9ib2RhLWJ1aWxkZXIuYm9kYS1ob3N0LndvcmtlcnMuZGV2Lw==", Base64.DEFAULT));

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF08060F);
        web = new WebView(this);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setAllowFileAccessFromFileURLs(true);
        ws.setAllowUniversalAccessFromFileURLs(true);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setBackgroundColor(0xFF08060F);
        web.addJavascriptInterface(new Bridge(), "Boda");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                filePathCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false);
                try { startActivityForResult(Intent.createChooser(i, "اختار الملف"), FILE_PICK); }
                catch (ActivityNotFoundException e) { filePathCallback = null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return handle(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return handle(Uri.parse(u)); }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        web.loadUrl(HOME);
    }

    private boolean handle(Uri u) {
        if (u == null) return false;
        String s = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if ("http".equals(s) || "https".equals(s) || "file".equals(s) || "about".equals(s) || "data".equals(s) || "blob".equals(s) || "javascript".equals(s)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
        return true;
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_PICK) {
            if (filePathCallback != null) {
                Uri[] out = null;
                if (res == RESULT_OK && data != null) {
                    if (data.getData() != null) out = new Uri[]{ data.getData() };
                    else if (data.getClipData() != null) {
                        int n = data.getClipData().getItemCount();
                        out = new Uri[n];
                        for (int i = 0; i < n; i++) out[i] = data.getClipData().getItemAt(i).getUri();
                    }
                }
                filePathCallback.onReceiveValue(out);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private void toast(final String m) { runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, m, Toast.LENGTH_SHORT).show(); } }); }
    private void js(final String code) { runOnUiThread(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(code, null); } }); }

    public class Bridge {
        @JavascriptInterface
        public void toastMsg(String m) { toast(m); }

        @JavascriptInterface
        public void bgStart() {
            try {
                Intent i = new Intent(MainActivity.this, MediaService.class);
                if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
            } catch (Exception e) {}
        }

        @JavascriptInterface
        public void bgStop() {
            try { stopService(new Intent(MainActivity.this, MediaService.class)); } catch (Exception e) {}
        }

        @JavascriptInterface
        public void openUrl(String u) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) { toast("مش قادر أفتح اللينك"); }
        }

        @JavascriptInterface
        public void share(String u) {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, u);
                startActivity(Intent.createChooser(i, "مشاركة"));
            } catch (Exception e) { toast("مش قادر أشارك"); }
        }

        @JavascriptInterface
        public boolean canInstall() {
            if (Build.VERSION.SDK_INT >= 26) return getPackageManager().canRequestPackageInstalls();
            return true;
        }

        @JavascriptInterface
        public void installSettings() {
            if (Build.VERSION.SDK_INT >= 26) {
                try {
                    Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                    return;
                } catch (Exception e) {}
            }
            toast("افتح الإعدادات واسمح بالتثبيت من التطبيق");
        }

        @JavascriptInterface
        public void install(final String url) {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                toast("اسمح للتطبيق بالتثبيت مرة واحدة");
                installSettings();
                return;
            }
            toast("بنزّل التطبيق…");
            new Thread(new Runnable() {
                public void run() {
                    try {
                        URL u = new URL(url);
                        HttpURLConnection c = (HttpURLConnection) u.openConnection();
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(60000);
                        c.connect();
                        int total = c.getContentLength();
                        InputStream in = c.getInputStream();
                        File out = new File(getCacheDir(), "update.apk");
                        FileOutputStream fos = new FileOutputStream(out);
                        byte[] buf = new byte[65536];
                        int n; long done = 0; int last = -1;
                        while ((n = in.read(buf)) > 0) {
                            fos.write(buf, 0, n);
                            done += n;
                            if (total > 0) {
                                int pct = (int) (done * 100 / total);
                                if (pct / 10 != last) { last = pct / 10; js("Boda_progress && Boda_progress(" + pct + ",'بنزّل التطبيق');"); }
                            }
                        }
                        fos.close(); in.close();
                        js("Boda_progress && Boda_progress(100,'التثبيت');");
                        Uri apkUri = Uri.parse("content://com.boda.studio.apk/update.apk");
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setDataAndType(apkUri, "application/vnd.android.package-archive");
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                    } catch (Exception e) {
                        toast("التنزيل فشل، جرّب تاني");
                    }
                }
            }).start();
        }
    }

    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
