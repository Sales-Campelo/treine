package expo.modules.treineoverlay

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** Estado exibido na bolha (montado no JS a partir do liveSummary). */
class OverlayState : Record {
  @Field var title: String = ""
  @Field var detail: String = ""
  /** "Série 2/4" / "Próx. série 2/4" / "Round 3/8" — pílula em destaque. */
  @Field var setLabel: String? = null
  /** Métricas da série em pílulas ("8 reps", "26 kg"). Vazio = mostra `detail`. */
  @Field var metrics: List<String> = emptyList()
  @Field var next: String? = null
  @Field var status: String = ""
  @Field var statusColor: String = "#38BDF8"
  @Field var progress: Double = 0.0
  /** "down" (regressivo até anchorMs) ou "up" (progressivo desde anchorMs). */
  @Field var timerMode: String = "up"
  @Field var anchorMs: Double = 0.0
  @Field var paused: Boolean = false
  /** Valor exibido enquanto pausado (ms restantes ou decorridos). */
  @Field var frozenMs: Double = 0.0
  @Field var canAdjust: Boolean = false
  @Field var primaryLabel: String = "Concluir"
  @Field var primaryId: String = "done"
  /** "check" | "skip" | "chart" */
  @Field var primaryIcon: String = "check"
  @Field var completed: Boolean = false
}

/**
 * Bolha do treino sobre outros apps. Aparece quando o app vai para segundo plano com um treino
 * ativo ("armado" pelo JS) e a permissão "Exibir sobre outros apps" concedida; some quando o app volta.
 */
class TreineOverlayModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var controller: OverlayController? = null
  private var armed = false
  private var state: OverlayState? = null

  private val context: Context?
    get() = appContext.reactContext?.applicationContext

  private fun canDraw(): Boolean {
    val ctx = context ?: return false
    return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && Settings.canDrawOverlays(ctx)
  }

  private fun ensureController(): OverlayController? {
    val ctx = context ?: return null
    return controller ?: OverlayController(ctx) { id -> onAction(id) }.also { controller = it }
  }

  private fun onAction(id: String) {
    if (id == "open") {
      openApp()
      return
    }
    sendEvent(EVENT_ACTION, mapOf("id" to id))
  }

  private fun openApp() {
    val ctx = context ?: return
    val intent = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
    try {
      ctx.startActivity(intent)
    } catch (e: Exception) {
    }
  }

  override fun definition() = ModuleDefinition {
    Name("TreineOverlay")
    Events(EVENT_ACTION)

    Function("isSupported") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
    }

    Function("canDraw") {
      canDraw()
    }

    Function("openPermissionSettings") {
      val ctx = context ?: return@Function false
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@Function false
      val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}"))
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        ctx.startActivity(intent)
        true
      } catch (e: Exception) {
        false
      }
    }

    Function("setArmed") { value: Boolean ->
      main.post {
        armed = value
        if (!value) controller?.hide()
      }
    }

    Function("update") { next: OverlayState ->
      main.post {
        state = next
        controller?.render(next)
      }
    }

    OnActivityEntersBackground {
      main.post {
        val s = state
        if (armed && s != null && canDraw()) ensureController()?.show(s)
      }
    }

    OnActivityEntersForeground {
      main.post { controller?.hide(resetDismissed = true) }
    }

    OnDestroy {
      main.post {
        controller?.destroy()
        controller = null
      }
    }
  }

  companion object {
    const val EVENT_ACTION = "onOverlayAction"
  }
}
