package com.boda.raneem20271;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.view.View;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

public class MainActivity extends Activity {
    private WebView web;
    private String bg = Config.BG == null || Config.BG.isEmpty() ? "#0b0714" : Config.BG;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if ("pdf".equals(Config.MODE)) { showPdf(); return; }
        FrameLayout root = new FrameLayout(this);
        try { root.setBackgroundColor(Color.parseColor(bg)); } catch (Exception e) { root.setBackgroundColor(Color.BLACK); }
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
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);
        try { web.setBackgroundColor(Color.parseColor(bg)); } catch (Exception e) {}
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return handle(Uri.parse(url)); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return handle(r.getUrl()); }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(Config.HOME);
    }

    private boolean handle(Uri u) {
        if (u == null) return false;
        String s = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (("http".equals(s) || "https".equals(s)) && Config.HOST != null && Config.HOST.equalsIgnoreCase(u.getHost())) return false;
        if ("file".equals(s) || "about".equals(s) || "data".equals(s) || "javascript".equals(s) || "blob".equals(s)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) {}
        return true;
    }

    private void showPdf() {
        try {
            File f = new File(getCacheDir(), "doc.pdf");
            InputStream in = getAssets().open("doc.pdf");
            FileOutputStream out = new FileOutputStream(f);
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            out.close(); in.close();
            ParcelFileDescriptor pfd = ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
            PdfRenderer r = new PdfRenderer(pfd);
            ScrollView sv = new ScrollView(this);
            sv.setBackgroundColor(Color.parseColor("#111111"));
            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            int w = getResources().getDisplayMetrics().widthPixels;
            for (int i = 0; i < r.getPageCount(); i++) {
                PdfRenderer.Page p = r.openPage(i);
                float scale = (float) w / p.getWidth();
                Bitmap bmp = Bitmap.createBitmap(w, (int) (p.getHeight() * scale), Bitmap.Config.ARGB_8888);
                bmp.eraseColor(Color.WHITE);
                p.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                p.close();
                ImageView iv = new ImageView(this);
                iv.setImageBitmap(bmp);
                iv.setAdjustViewBounds(true);
                col.addView(iv);
            }
            r.close();
            sv.addView(col);
            setContentView(sv);
        } catch (Exception e) {
            TextView t = new TextView(this);
            t.setText("تعذر فتح الملف");
            t.setTextColor(Color.WHITE);
            t.setPadding(40, 80, 40, 40);
            setContentView(t);
        }
    }

    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); if (web != null) web.saveState(o); }
}
