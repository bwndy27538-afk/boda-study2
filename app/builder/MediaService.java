package com.boda.studio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

public class MediaService extends Service {
    private static final String CH = "boda_play";

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try { startForeground(71, build()); } catch (Exception e) {}
        return START_STICKY;
    }

    private Notification build() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CH) == null) {
                nm.createNotificationChannel(new NotificationChannel(CH, "تشغيل", NotificationManager.IMPORTANCE_LOW));
            }
        }
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setContentTitle("𝐵𝑜𝑑𝑎").setContentText("بيشتغل في الخلفية").setSmallIcon(android.R.drawable.ic_media_play).setOngoing(true);
        return b.build();
    }

    @Override public IBinder onBind(Intent i) { return null; }
}
