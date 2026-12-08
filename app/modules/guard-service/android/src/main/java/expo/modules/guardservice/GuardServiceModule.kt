package expo.modules.guardservice

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GuardServiceModule : Module() {
  private val ctx: Context get() = appContext.reactContext ?: throw CodedException("NO_CONTEXT", "No Android context", null)

  override fun definition() = ModuleDefinition {
    Name("GuardService")

    /** Must be called while the app is in front (Android refuses to start a microphone service from the background). */
    Function("start") { title: String, text: String ->
      val i = Intent(ctx, GuardService::class.java).putExtra(GuardService.EXTRA_TITLE, title).putExtra(GuardService.EXTRA_TEXT, text)
      try { ContextCompat.startForegroundService(ctx, i); true } catch (e: Exception) { throw CodedException("START_FAILED", e.message ?: "could not start", e) }
    }

    Function("stop") {
      ctx.stopService(Intent(ctx, GuardService::class.java))
      clearAlert()
    }

    Function("isRunning") { GuardService.running }

    /** Loud notification that can wake the screen and open the app: used when an alert starts while the app is in the background. */
    Function("alertNow") { title: String, text: String ->
      GuardService.ensureChannels(ctx)
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.notify(GuardService.ALERT_ID, GuardService.buildNotification(ctx, GuardService.CHANNEL_ALERT, title, text, ongoing = false, fullScreen = true))
    }

    Function("clearAlert") { clearAlert() }

    Function("ignoresBatteryOptimizations") {
      if (Build.VERSION.SDK_INT < 23) true
      else (ctx.getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(ctx.packageName)
    }

    /** Opens the system list where the user can set the app to "Unrestricted". No special permission is needed for this screen. */
    Function("openBatterySettings") {
      val i = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }
  }

  private fun clearAlert() {
    (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(GuardService.ALERT_ID)
  }
}
