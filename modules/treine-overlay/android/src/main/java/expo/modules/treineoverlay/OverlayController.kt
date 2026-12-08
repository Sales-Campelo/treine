package expo.modules.treineoverlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextUtils
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** Paleta do app (src/core/theme/tokens.ts). */
internal object C {
  val surfaceLow = Color.parseColor("#121316")
  val surface = Color.parseColor("#1A1C20")
  val surfaceHigh = Color.parseColor("#292A2D")
  val border = Color.parseColor("#2A2E35")
  val onSurface = Color.parseColor("#E3E2E6")
  val textSubtle = Color.parseColor("#BDC8D1")
  val primary = Color.parseColor("#38BDF8")
  val onPrimary = Color.parseColor("#0A0A0A")
  val primaryTint = Color.argb(31, 56, 189, 248)
  val primaryBorder = Color.argb(51, 56, 189, 248)
  val cardBorder = Color.argb(89, 56, 189, 248)
  val warning = Color.parseColor("#FBBF24")
  val danger = Color.parseColor("#F43F5E")
}

/** Ícones simples desenhados em Canvas (sem recursos). */
internal class IconView(ctx: Context, var kind: String, var color: Int) : View(ctx) {
  private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }

  override fun onDraw(c: Canvas) {
    val w = width.toFloat()
    val h = height.toFloat()
    p.color = color
    p.strokeWidth = w * 0.11f
    p.style = Paint.Style.STROKE
    val path = Path()
    when (kind) {
      "check" -> {
        path.moveTo(w * 0.18f, h * 0.52f); path.lineTo(w * 0.42f, h * 0.76f); path.lineTo(w * 0.84f, h * 0.28f)
        c.drawPath(path, p)
      }
      "pause" -> {
        c.drawLine(w * 0.34f, h * 0.22f, w * 0.34f, h * 0.78f, p)
        c.drawLine(w * 0.66f, h * 0.22f, w * 0.66f, h * 0.78f, p)
      }
      "play" -> {
        p.style = Paint.Style.FILL
        path.moveTo(w * 0.28f, h * 0.18f); path.lineTo(w * 0.82f, h * 0.5f); path.lineTo(w * 0.28f, h * 0.82f); path.close()
        c.drawPath(path, p)
      }
      "next", "skip" -> {
        p.style = Paint.Style.FILL
        path.moveTo(w * 0.18f, h * 0.2f); path.lineTo(w * 0.62f, h * 0.5f); path.lineTo(w * 0.18f, h * 0.8f); path.close()
        c.drawPath(path, p)
        p.style = Paint.Style.STROKE
        c.drawLine(w * 0.78f, h * 0.2f, w * 0.78f, h * 0.8f, p)
      }
      "expand" -> {
        c.drawLine(w * 0.58f, h * 0.22f, w * 0.78f, h * 0.22f, p); c.drawLine(w * 0.78f, h * 0.22f, w * 0.78f, h * 0.42f, p)
        c.drawLine(w * 0.78f, h * 0.22f, w * 0.56f, h * 0.44f, p)
        c.drawLine(w * 0.22f, h * 0.58f, w * 0.22f, h * 0.78f, p); c.drawLine(w * 0.22f, h * 0.78f, w * 0.42f, h * 0.78f, p)
        c.drawLine(w * 0.22f, h * 0.78f, w * 0.44f, h * 0.56f, p)
      }
      "collapse" -> c.drawLine(w * 0.24f, h * 0.62f, w * 0.76f, h * 0.62f, p)
      "close" -> {
        c.drawLine(w * 0.28f, h * 0.28f, w * 0.72f, h * 0.72f, p)
        c.drawLine(w * 0.72f, h * 0.28f, w * 0.28f, h * 0.72f, p)
      }
      "chart" -> {
        c.drawLine(w * 0.25f, h * 0.8f, w * 0.25f, h * 0.5f, p)
        c.drawLine(w * 0.5f, h * 0.8f, w * 0.5f, h * 0.25f, p)
        c.drawLine(w * 0.75f, h * 0.8f, w * 0.75f, h * 0.6f, p)
      }
    }
  }
}

/** Container que deixa os botões funcionarem, mas assume o toque quando vira arrasto. */
@SuppressLint("ViewConstructor")
internal class DragFrame(ctx: Context, private val listener: Listener) : FrameLayout(ctx) {
  interface Listener {
    fun onDragStart()
    fun onDrag(dx: Float, dy: Float, rawX: Float, rawY: Float)
    fun onDragEnd(rawX: Float, rawY: Float)
    fun onTap()
  }

  private val slop = ViewConfiguration.get(ctx).scaledTouchSlop
  private var downX = 0f
  private var downY = 0f
  private var dragging = false

  override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
    when (e.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downX = e.rawX; downY = e.rawY; dragging = false
      }
      MotionEvent.ACTION_MOVE -> if (!dragging && (abs(e.rawX - downX) > slop || abs(e.rawY - downY) > slop)) {
        dragging = true
        listener.onDragStart()
        return true
      }
    }
    return dragging
  }

  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(e: MotionEvent): Boolean {
    when (e.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downX = e.rawX; downY = e.rawY; dragging = false
      }
      MotionEvent.ACTION_MOVE -> {
        if (!dragging && (abs(e.rawX - downX) > slop || abs(e.rawY - downY) > slop)) {
          dragging = true
          listener.onDragStart()
        }
        if (dragging) {
          listener.onDrag(e.rawX - downX, e.rawY - downY, e.rawX, e.rawY)
        }
      }
      MotionEvent.ACTION_UP -> {
        if (dragging) listener.onDragEnd(e.rawX, e.rawY) else listener.onTap()
        dragging = false
      }
      MotionEvent.ACTION_CANCEL -> {
        if (dragging) listener.onDragEnd(e.rawX, e.rawY)
        dragging = false
      }
    }
    return true
  }
}

/**
 * Janela TYPE_APPLICATION_OVERLAY com o card do treino (expandido) ou a pílula (recolhida).
 * Tudo roda na main thread.
 */
class OverlayController(private val ctx: Context, private val onAction: (String) -> Unit) {
  private val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private val main = Handler(Looper.getMainLooper())
  private val density = ctx.resources.displayMetrics.density
  private fun dp(v: Float) = (v * density).toInt()
  private fun dp(v: Int) = dp(v.toFloat())

  private var root: DragFrame? = null
  private var params: WindowManager.LayoutParams? = null
  private var target: View? = null
  private var state: OverlayState? = null
  private var collapsed = false
  /** Fechada pelo usuário (arrastou até o ×): só volta na próxima ida ao segundo plano. */
  private var dismissed = false
  private var startX = 0
  private var startY = 0
  private var savedX: Int? = null
  private var savedY: Int? = null

  // Views do card
  private lateinit var progressFill: View
  private lateinit var progressRest: View
  private lateinit var timerText: TextView
  private lateinit var timerDot: View
  private lateinit var minusChip: View
  private lateinit var plusChip: View
  private lateinit var titleText: TextView
  private lateinit var statusText: TextView
  private lateinit var detailText: TextView
  private lateinit var nextText: TextView
  /** Linha de pílulas: série em destaque + métricas (reps, kg…). Cada pílula mostra o texto inteiro. */
  private lateinit var pillsRow: LinearLayout
  private lateinit var setPill: TextView
  private val metricPills = mutableListOf<TextView>()
  /** Segunda linha de pílulas: usada quando as métricas não cabem ao lado da série. */
  private lateinit var pillsRow2: LinearLayout
  private val metricPills2 = mutableListOf<TextView>()
  private lateinit var primaryBtn: LinearLayout
  private lateinit var primaryIcon: IconView
  private lateinit var primaryLabel: TextView
  private lateinit var pauseBtn: LinearLayout
  private lateinit var pauseIcon: IconView
  private lateinit var pauseLabel: TextView
  private lateinit var nextBtn: View
  private lateinit var buttonsRow: LinearLayout
  // Views da pílula
  private lateinit var pillTimer: TextView
  private lateinit var pillDot: View
  private lateinit var pillStatus: TextView

  private val ticker = object : Runnable {
    override fun run() {
      updateTimer()
      main.postDelayed(this, 250)
    }
  }

  private val overlayType: Int
    get() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else LEGACY_TYPE

  private val screenW get() = ctx.resources.displayMetrics.widthPixels
  private val screenH get() = ctx.resources.displayMetrics.heightPixels

  // ------------------------------------------------------------------ ciclo de vida

  fun show(s: OverlayState) {
    state = s
    if (dismissed || root != null) {
      render(s)
      return
    }
    build()
    render(s)
    main.removeCallbacks(ticker)
    main.post(ticker)
  }

  fun hide(resetDismissed: Boolean = false) {
    if (resetDismissed) dismissed = false
    main.removeCallbacks(ticker)
    removeTarget()
    root?.let { v ->
      params?.let { savedX = it.x; savedY = it.y }
      try {
        wm.removeView(v)
      } catch (e: Exception) {
      }
    }
    root = null
  }

  fun destroy() = hide(resetDismissed = true)

  fun render(s: OverlayState) {
    state = s
    if (root == null) return
    val frac = min(1.0, max(0.0, s.progress)).toFloat()
    (progressFill.layoutParams as LinearLayout.LayoutParams).weight = frac
    (progressRest.layoutParams as LinearLayout.LayoutParams).weight = 1f - frac
    progressFill.requestLayout()

    val statusColor = parseColor(s.statusColor, C.primary)
    val dotColor = if (s.paused) C.warning else C.primary
    (timerDot.background as GradientDrawable).setColor(dotColor)
    (pillDot.background as GradientDrawable).setColor(dotColor)

    minusChip.visibility = if (s.canAdjust) View.VISIBLE else View.GONE
    plusChip.visibility = if (s.canAdjust) View.VISIBLE else View.GONE

    titleText.text = s.title
    statusText.text = s.status
    statusText.setTextColor(statusColor)
    pillStatus.text = s.status
    pillStatus.setTextColor(statusColor)
    detailText.text = s.detail
    val label = s.setLabel
    val hasPills = !label.isNullOrBlank() || s.metrics.isNotEmpty()
    pillsRow.visibility = if (hasPills) View.VISIBLE else View.GONE
    detailText.visibility = if (hasPills) View.GONE else View.VISIBLE
    setPill.visibility = if (label.isNullOrBlank()) View.GONE else View.VISIBLE
    setPill.text = label ?: ""
    // Estima a largura das pílulas; se não couber numa linha, as métricas descem para a segunda.
    val pillPx = { t: String -> setPill.paint.measureText(t) + dp(26) }
    val needed = (if (label.isNullOrBlank()) 0f else pillPx(label)) + s.metrics.sumOf { pillPx(it).toDouble() }.toFloat()
    val available = screenW - dp(20) - dp(12) - dp(28)
    val wrap = needed > available
    val shown = if (wrap) metricPills2 else metricPills
    val hidden = if (wrap) metricPills else metricPills2
    hidden.forEach { it.visibility = View.GONE }
    shown.forEachIndexed { i, tv ->
      val m = s.metrics.getOrNull(i)
      tv.visibility = if (m.isNullOrBlank()) View.GONE else View.VISIBLE
      tv.text = m ?: ""
    }
    pillsRow2.visibility = if (hasPills && wrap) View.VISIBLE else View.GONE
    val nx = s.next
    if (nx.isNullOrBlank()) {
      nextText.visibility = View.GONE
    } else {
      val sb = SpannableStringBuilder("Próximo: ")
      sb.setSpan(ForegroundColorSpan(C.primary), 0, sb.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      sb.setSpan(StyleSpan(Typeface.BOLD), 0, sb.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      sb.append(nx)
      nextText.text = sb
      nextText.visibility = View.VISIBLE
    }

    primaryLabel.text = s.primaryLabel
    primaryIcon.kind = s.primaryIcon
    primaryIcon.invalidate()
    pauseIcon.kind = if (s.paused) "play" else "pause"
    pauseIcon.invalidate()
    pauseLabel.text = if (s.paused) "Retomar" else "Pausar"
    pauseBtn.visibility = if (s.completed) View.GONE else View.VISIBLE
    nextBtn.visibility = if (s.completed) View.GONE else View.VISIBLE
    updateTimer()
  }

  // ------------------------------------------------------------------ timer

  private fun updateTimer() {
    val s = state ?: return
    if (root == null) return
    val ms: Double = when {
      s.paused || s.completed -> s.frozenMs
      s.timerMode == "down" -> max(0.0, s.anchorMs - System.currentTimeMillis())
      else -> max(0.0, System.currentTimeMillis() - s.anchorMs)
    }
    val secs = if (s.timerMode == "down" && !s.completed) ceil(ms / 1000.0).toLong() else floor(ms / 1000.0).toLong()
    val txt = String.format("%02d:%02d", secs / 60, secs % 60)
    timerText.text = txt
    pillTimer.text = txt
  }

  // ------------------------------------------------------------------ montagem

  private fun rounded(color: Int, radiusDp: Float, strokeColor: Int? = null, strokeDp: Float = 1f) = GradientDrawable().apply {
    shape = GradientDrawable.RECTANGLE
    cornerRadius = radiusDp * density
    setColor(color)
    if (strokeColor != null) setStroke(dp(strokeDp).coerceAtLeast(1), strokeColor)
  }

  private fun dot(sizeDp: Int): View = View(ctx).apply {
    background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(C.primary) }
    layoutParams = LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp))
  }

  private fun text(sizeSp: Float, color: Int, bold: Boolean = false): TextView = TextView(ctx).apply {
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
    setTextColor(color)
    typeface = if (bold) Typeface.create("sans-serif", Typeface.BOLD) else Typeface.create("sans-serif", Typeface.NORMAL)
    maxLines = 1
    ellipsize = TextUtils.TruncateAt.END
    includeFontPadding = false
  }

  private fun iconButton(kind: String, action: () -> Unit): View = FrameLayout(ctx).apply {
    background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(C.surfaceHigh) }
    layoutParams = LinearLayout.LayoutParams(dp(36), dp(36)).apply { marginStart = dp(6) }
    addView(IconView(ctx, kind, C.onSurface), FrameLayout.LayoutParams(dp(18), dp(18), Gravity.CENTER))
    setOnClickListener { action() }
  }

  private fun chip(label: String, id: String): View = text(13f, C.onSurface, bold = true).apply {
    this.text = label
    gravity = Gravity.CENTER
    background = rounded(C.surfaceHigh, 999f, C.border)
    setPadding(dp(10), 0, dp(10), 0)
    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(30)).apply { marginStart = dp(6) }
    setOnClickListener { onAction(id) }
  }

  /** Pílula sem corte de texto (largura = conteúdo). */
  private fun infoPill(strong: Boolean): TextView = TextView(ctx).apply {
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
    setTextColor(if (strong) C.onPrimary else C.onSurface)
    typeface = Typeface.create("sans-serif", Typeface.BOLD)
    fontFeatureSettings = "tnum"
    maxLines = 1
    includeFontPadding = false
    gravity = Gravity.CENTER
    background = if (strong) rounded(C.primary, 999f) else rounded(C.surfaceHigh, 999f, C.border)
    setPadding(dp(10), dp(5), dp(10), dp(5))
    layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(6) }
  }

  private fun actionButton(kind: String, label: String, bg: Int, border: Int, fg: Int, weight: Float, iconFirst: Boolean = true): Triple<LinearLayout, IconView, TextView> {
    val icon = IconView(ctx, kind, fg)
    val tv = text(13f, fg, bold = true).apply { this.text = label }
    val btn = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      background = rounded(bg, 14f, border)
      setPadding(dp(6), 0, dp(6), 0)
      layoutParams = LinearLayout.LayoutParams(0, dp(46), weight).apply { marginStart = dp(4); marginEnd = dp(4) }
      val ilp = LinearLayout.LayoutParams(dp(16), dp(16))
      if (iconFirst) {
        addView(icon, ilp)
        addView(tv, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(6) })
      } else {
        addView(tv)
        addView(icon, LinearLayout.LayoutParams(dp(16), dp(16)).apply { marginStart = dp(6) })
      }
    }
    return Triple(btn, icon, tv)
  }

  private fun buildCard(): View {
    val card = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      background = rounded(C.surfaceLow, 24f, C.cardBorder)
      clipToOutline = true
      elevation = dp(10).toFloat()
    }

    // Progresso do treino
    val progress = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      setBackgroundColor(C.surfaceHigh)
    }
    progressFill = View(ctx).apply { setBackgroundColor(C.primary) }
    progressRest = View(ctx)
    progress.addView(progressFill, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 0f))
    progress.addView(progressRest, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f))
    card.addView(progress, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(4)))

    val body = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(14), dp(12), dp(14), dp(14))
    }
    card.addView(body, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

    // Linha 1: timer, ±15s, recolher, abrir app
    val row1 = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
    val pill = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      background = rounded(C.primaryTint, 999f, C.primaryBorder)
      setPadding(dp(12), 0, dp(14), 0)
    }
    timerDot = dot(8)
    timerText = text(18f, C.onSurface, bold = true).apply { fontFeatureSettings = "tnum" }
    pill.addView(timerDot)
    pill.addView(timerText, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8) })
    row1.addView(pill, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(38)))
    minusChip = chip("-15s", "minus15")
    plusChip = chip("+15s", "plus15")
    row1.addView(minusChip)
    row1.addView(plusChip)
    row1.addView(View(ctx), LinearLayout.LayoutParams(0, 1, 1f))
    row1.addView(iconButton("collapse") { setCollapsed(true) })
    row1.addView(iconButton("expand") { onAction("open") })
    body.addView(row1)

    body.addView(View(ctx).apply { setBackgroundColor(C.border) }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)).apply { topMargin = dp(12); bottomMargin = dp(10) })

    // Linha 2: exercício (até 2 linhas) + status
    val row2 = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.TOP }
    titleText = text(17f, C.onSurface, bold = true).apply { maxLines = 2 }
    statusText = text(11f, C.primary, bold = true).apply { letterSpacing = 0.08f }
    row2.addView(titleText, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    row2.addView(statusText, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8); topMargin = dp(3) })
    body.addView(row2)

    // Linha 3: pílulas da série (Série 2/4 • 8 reps • 26 kg) — ou o texto de detalhe como fallback
    pillsRow = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
    setPill = infoPill(strong = true)
    pillsRow.addView(setPill)
    repeat(3) { infoPill(strong = false).also { metricPills.add(it); pillsRow.addView(it) } }
    body.addView(pillsRow, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
    pillsRow2 = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; visibility = View.GONE }
    repeat(3) { infoPill(strong = false).also { metricPills2.add(it); pillsRow2.addView(it) } }
    body.addView(pillsRow2, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(6) })
    detailText = text(13f, C.textSubtle).apply { maxLines = 2 }
    body.addView(detailText, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(6) })

    // Linha 4: próximo exercício, largura total (é a única que pode cortar com "…")
    nextText = text(12f, C.onSurface)
    body.addView(nextText, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })

    // Botões (pesos iguais, rótulos curtos)
    buttonsRow = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
    val (pb, pi, pl) = actionButton("check", "Concluir", C.primary, C.primary, C.onPrimary, 1f)
    primaryBtn = pb; primaryIcon = pi; primaryLabel = pl
    primaryBtn.setOnClickListener { state?.let { onAction(it.primaryId) } }
    val (zb, zi, zl) = actionButton("pause", "Pausar", C.primaryTint, C.primaryBorder, C.primary, 1f)
    pauseBtn = zb; pauseIcon = zi; pauseLabel = zl
    pauseBtn.setOnClickListener { onAction(if (state?.paused == true) "resume" else "pause") }
    val (nb, _, _) = actionButton("next", "Próximo", C.surface, C.border, C.onSurface, 1f, iconFirst = false)
    nextBtn = nb
    nextBtn.setOnClickListener { onAction("skip") }
    buttonsRow.addView(primaryBtn)
    buttonsRow.addView(pauseBtn)
    buttonsRow.addView(nextBtn)
    body.addView(buttonsRow, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
      topMargin = dp(12); marginStart = -dp(4); marginEnd = -dp(4)
    })
    return card
  }

  private fun buildPill(): View {
    val pill = LinearLayout(ctx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      background = rounded(C.surfaceLow, 999f, C.cardBorder)
      elevation = dp(10).toFloat()
      setPadding(dp(14), 0, dp(16), 0)
    }
    pillDot = dot(8)
    pillTimer = text(17f, C.onSurface, bold = true).apply { fontFeatureSettings = "tnum" }
    pillStatus = text(10f, C.primary, bold = true).apply { letterSpacing = 0.08f }
    pill.addView(pillDot)
    pill.addView(pillTimer, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8) })
    pill.addView(pillStatus, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(10) })
    return pill
  }

  private var cardView: View? = null
  private var pillView: View? = null

  private fun build() {
    val frame = DragFrame(ctx, object : DragFrame.Listener {
      override fun onDragStart() {
        val p = params ?: return
        startX = p.x; startY = p.y
        addTarget()
      }

      override fun onDrag(dx: Float, dy: Float, rawX: Float, rawY: Float) {
        val p = params ?: return
        val v = root ?: return
        p.x = (startX + dx).toInt().coerceIn(0, max(0, screenW - v.width))
        p.y = (startY + dy).toInt().coerceIn(0, max(0, screenH - v.height))
        try {
          wm.updateViewLayout(v, p)
        } catch (e: Exception) {
        }
        target?.alpha = if (overTarget(rawY)) 1f else 0.6f
      }

      override fun onDragEnd(rawX: Float, rawY: Float) {
        val close = overTarget(rawY)
        removeTarget()
        if (close) {
          dismissed = true
          hide()
        }
      }

      override fun onTap() {
        if (collapsed) setCollapsed(false)
      }
    })
    // Margem para a sombra (elevation) não ser cortada pela janela.
    frame.setPadding(dp(6), dp(6), dp(6), dp(6))
    frame.clipToPadding = false
    val card = buildCard()
    val pill = buildPill()
    cardView = card
    pillView = pill
    frame.addView(card, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    frame.addView(pill, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(46)))
    card.visibility = if (collapsed) View.GONE else View.VISIBLE
    pill.visibility = if (collapsed) View.VISIBLE else View.GONE

    val p = WindowManager.LayoutParams(
      windowWidth(),
      WindowManager.LayoutParams.WRAP_CONTENT,
      overlayType,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.TOP or Gravity.START
      x = savedX ?: dp(10)
      y = savedY ?: (screenH - dp(410))
    }
    params = p
    root = frame
    try {
      wm.addView(frame, p)
    } catch (e: Exception) {
      root = null
      params = null
    }
  }

  private fun windowWidth(): Int = if (collapsed) WindowManager.LayoutParams.WRAP_CONTENT else screenW - dp(20)

  private fun setCollapsed(value: Boolean) {
    collapsed = value
    val v = root ?: return
    val p = params ?: return
    cardView?.visibility = if (value) View.GONE else View.VISIBLE
    pillView?.visibility = if (value) View.VISIBLE else View.GONE
    p.width = windowWidth()
    if (!value) {
      p.x = dp(10)
      p.y = p.y.coerceIn(0, max(0, screenH - dp(380)))
    }
    try {
      wm.updateViewLayout(v, p)
    } catch (e: Exception) {
    }
  }

  // ------------------------------------------------------------------ área de fechar (×)

  private fun overTarget(rawY: Float) = rawY > screenH - dp(140)

  private fun addTarget() {
    if (target != null) return
    val size = dp(60)
    val v = FrameLayout(ctx).apply {
      background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.argb(230, 20, 20, 22)); setStroke(dp(2), C.danger) }
      addView(IconView(ctx, "close", C.danger), FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
      alpha = 0.6f
    }
    val p = WindowManager.LayoutParams(
      size, size, overlayType,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
      y = dp(56)
    }
    try {
      wm.addView(v, p)
      target = v
    } catch (e: Exception) {
    }
  }

  private fun removeTarget() {
    target?.let {
      try {
        wm.removeView(it)
      } catch (e: Exception) {
      }
    }
    target = null
  }

  private fun parseColor(hex: String, fallback: Int) = try {
    Color.parseColor(hex)
  } catch (e: Exception) {
    fallback
  }

  private companion object {
    @Suppress("DEPRECATION")
    val LEGACY_TYPE: Int = WindowManager.LayoutParams.TYPE_PHONE
  }
}
