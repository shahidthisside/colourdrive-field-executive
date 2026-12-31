package com.colourdrive.fieldexec.ui.common

import android.app.Activity
import android.content.Context
import android.view.View
import android.view.inputmethod.InputMethodManager
import android.widget.Toast
import androidx.annotation.ColorRes
import androidx.core.content.ContextCompat
import com.colourdrive.fieldexec.R
import org.json.JSONObject
import retrofit2.HttpException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.text.NumberFormat
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

fun View.visibleIf(condition: Boolean) {
    visibility = if (condition) View.VISIBLE else View.GONE
}

fun Context.toast(message: String) {
    Toast.makeText(this, message, Toast.LENGTH_LONG).show()
}

fun Activity.hideKeyboard() {
    val view = currentFocus ?: return
    val manager = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
    manager.hideSoftInputFromWindow(view.windowToken, 0)
}

fun formatRupees(value: Double?): String {
    if (value == null) return "Not quoted"
    val format = NumberFormat.getNumberInstance(Locale("en", "IN"))
    format.maximumFractionDigits = 0
    return "₹" + format.format(value)
}

private fun parseTimestamp(value: String?): LocalDateTime? {
    if (value.isNullOrBlank()) return null
    return runCatching { OffsetDateTime.parse(value).toLocalDateTime() }
        .recoverCatching { LocalDateTime.parse(value) }
        .getOrNull()
}

fun formatTime(value: String?): String {
    val dateTime = parseTimestamp(value) ?: return "--"
    return dateTime.format(DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH))
}

fun formatDateTime(value: String?): String {
    val dateTime = parseTimestamp(value) ?: return "--"
    return dateTime.format(DateTimeFormatter.ofPattern("d MMM, h:mm a", Locale.ENGLISH))
}

fun statusLabel(status: String?): String = when (status) {
    "pending" -> "Pending"
    "visited" -> "Visited"
    "follow_up" -> "Follow up"
    "converted" -> "Converted"
    else -> "Unknown"
}

@ColorRes
fun statusColor(status: String?): Int = when (status) {
    "pending" -> R.color.status_pending
    "visited" -> R.color.status_visited
    "follow_up" -> R.color.status_follow_up
    "converted" -> R.color.status_converted
    else -> R.color.text_secondary
}

@ColorRes
fun statusBackground(status: String?): Int = when (status) {
    "pending" -> R.color.status_pending_bg
    "visited" -> R.color.status_visited_bg
    "follow_up" -> R.color.status_follow_up_bg
    "converted" -> R.color.status_converted_bg
    else -> R.color.surface_muted
}

fun outcomeLabel(outcome: String?): String = when (outcome) {
    "quote_shared" -> "Quote shared"
    "follow_up" -> "Follow up"
    "not_interested" -> "Not interested"
    "converted" -> "Converted"
    else -> "Visit logged"
}

fun priorityLabel(priority: String?): String = when (priority) {
    "high" -> "High priority"
    "medium" -> "Medium priority"
    "low" -> "Low priority"
    else -> ""
}

fun initialsOf(name: String): String {
    val parts = name.trim().split(" ").filter { it.isNotBlank() }
    return when {
        parts.isEmpty() -> "?"
        parts.size == 1 -> parts[0].take(1).uppercase(Locale.ENGLISH)
        else -> (parts[0].take(1) + parts[1].take(1)).uppercase(Locale.ENGLISH)
    }
}

/** Turns a failed API call into something worth showing a field executive. */
fun apiErrorMessage(error: Throwable): String = when (error) {
    is HttpException -> {
        val body = runCatching { error.response()?.errorBody()?.string() }.getOrNull()
        val message = body?.let {
            runCatching { JSONObject(it).optJSONObject("error")?.optString("message") }.getOrNull()
        }
        message?.takeIf { it.isNotBlank() } ?: "Request failed (HTTP ${error.code()})."
    }
    is UnknownHostException, is ConnectException, is SocketTimeoutException ->
        "Cannot reach the server. Check that the API is running and that the server URL is correct."
    else -> error.message ?: "Something went wrong."
}

fun isUnauthorized(error: Throwable): Boolean = error is HttpException && error.code() == 401

fun Context.color(@ColorRes resId: Int): Int = ContextCompat.getColor(this, resId)
