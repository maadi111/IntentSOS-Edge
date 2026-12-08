package expo.modules.guardservice

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/**
 * Keeps the app process alive (foreground service + a partial wake lock) while protection mode is on,
 * so the accelerometer, GPS and speech recognizer, which all run in the JS side, keep working with the
 * screen off or the app in the background. It does no detection itself.
 */
class GuardService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      release(); stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY
    }
    val title = intent?.getStringExtra(EXTRA_TITLE) ?: "Protection is on"
    val text = intent?.getStringExtra(EXTRA_TEXT) ?: "Listening for impacts and calls for help."
    ensureChannels(this)
    val notification = buildNotification(this, CHANNEL_SERVICE, title, text, ongoing = true, fullScreen = false)

    // Android 14 checks the runtime permission for each declared type, so only claim what is granted.
    var type = 0
    if (Build.VERSION.SDK_INT >= 29) {
      if (has(Manifest.permission.RECORD_AUDIO)) type = type or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      if (has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION)) {
        type = type or ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
      }
    }
    try {
      if (Build.VERSION.SDK_INT >= 29 && type != 0) startForeground(NOTIFICATION_ID, notification, type)
      else startForeground(NOTIFICATION_ID, notification)
    } catch (e: Exception) {
      stopSelf(); return START_NOT_STICKY
    }
    acquire()
    running = true
    // If the system kills the process the JS detectors are gone too, so there is nothing to restart.
    return START_NOT_STICKY
  }

  override fun onDestroy() { release(); running = false; super.onDestroy() }

  private fun has(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

  private fun acquire() {
    if (wakeLock?.isHeld == true) return
    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "intentsos:guard").apply { setReferenceCounted(false); acquire() }
  }
  private fun release() { try { if (wakeLock?.isHeld == true) wakeLock?.release() } catch (e: Exception) { /* already released */ }; wakeLock = null }

  companion object {
    const val ACTION_STOP = "expo.modules.guardservice.STOP"
    const val EXTRA_TITLE = "title"
    const val EXTRA_TEXT = "text"
    const val CHANNEL_SERVICE = "guard_service"
    const val CHANNEL_ALERT = "guard_alert"
    const val NOTIFICATION_ID = 4107
    const val ALERT_ID = 4108
    @Volatile var running = false

    fun ensureChannels(ctx: Context) {
      if (Build.VERSION.SDK_INT < 26) return
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (nm.getNotificationChannel(CHANNEL_SERVICE) == null)
        nm.createNotificationChannel(NotificationChannel(CHANNEL_SERVICE, "Protection mode", NotificationManager.IMPORTANCE_LOW))
      if (nm.getNotificationChannel(CHANNEL_ALERT) == null)
        nm.createNotificationChannel(NotificationChannel(CHANNEL_ALERT, "Emergency alert", NotificationManager.IMPORTANCE_HIGH).apply {
          enableVibration(true)
        })
    }

    /** A notification that opens the app when tapped. With fullScreen it also tries to show the app over the lock screen. */
    @Suppress("DEPRECATION")
    fun buildNotification(ctx: Context, channel: String, title: String, text: String, ongoing: Boolean, fullScreen: Boolean): Notification {
      val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
      val pi = launch?.let { PendingIntent.getActivity(ctx, if (fullScreen) 1 else 0, it, flags) }
      val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else Notification.Builder(ctx)
      b.setSmallIcon(android.R.drawable.ic_dialog_alert).setContentTitle(title).setContentText(text)
        .setOngoing(ongoing).setCategory(if (fullScreen) Notification.CATEGORY_ALARM else Notification.CATEGORY_SERVICE)
      if (pi != null) { b.setContentIntent(pi); if (fullScreen) b.setFullScreenIntent(pi, true) }
      if (!fullScreen) b.setOnlyAlertOnce(true) else b.setAutoCancel(true)
      return b.build()
    }
  }
}
