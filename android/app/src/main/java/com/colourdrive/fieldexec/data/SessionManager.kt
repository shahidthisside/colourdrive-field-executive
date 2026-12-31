package com.colourdrive.fieldexec.data

import android.content.Context
import com.colourdrive.fieldexec.BuildConfig

/**
 * Holds the signed-in executive and the API base URL.
 *
 * For a production app the token would go in EncryptedSharedPreferences or the
 * Android Keystore. This demo keeps it in a private preferences file, which is
 * readable only by this app.
 */
class SessionManager(context: Context) {

    private val prefs = context.applicationContext
        .getSharedPreferences("colourdrive_session", Context.MODE_PRIVATE)

    val token: String?
        get() = prefs.getString(KEY_TOKEN, null)

    var baseUrl: String
        get() = prefs.getString(KEY_BASE_URL, null) ?: BuildConfig.API_BASE_URL
        set(value) = prefs.edit().putString(KEY_BASE_URL, normalizeUrl(value)).apply()

    val userName: String?
        get() = prefs.getString(KEY_USER_NAME, null)

    val userEmail: String?
        get() = prefs.getString(KEY_USER_EMAIL, null)

    val employeeCode: String?
        get() = prefs.getString(KEY_EMPLOYEE_CODE, null)

    val region: String?
        get() = prefs.getString(KEY_REGION, null)

    fun isLoggedIn(): Boolean = !token.isNullOrBlank()

    fun saveSession(token: String, user: User) {
        prefs.edit()
            .putString(KEY_TOKEN, token)
            .putString(KEY_USER_NAME, user.name)
            .putString(KEY_USER_EMAIL, user.email)
            .putString(KEY_EMPLOYEE_CODE, user.employeeCode)
            .putString(KEY_REGION, user.region)
            .apply()
    }

    fun clear() {
        prefs.edit()
            .remove(KEY_TOKEN)
            .remove(KEY_USER_NAME)
            .remove(KEY_USER_EMAIL)
            .remove(KEY_EMPLOYEE_CODE)
            .remove(KEY_REGION)
            .apply()
    }

    companion object {
        private const val KEY_TOKEN = "token"
        private const val KEY_BASE_URL = "base_url"
        private const val KEY_USER_NAME = "user_name"
        private const val KEY_USER_EMAIL = "user_email"
        private const val KEY_EMPLOYEE_CODE = "employee_code"
        private const val KEY_REGION = "region"

        /** Accepts "10.0.2.2:4000", "http://10.0.2.2:4000" and always ends with a slash. */
        fun normalizeUrl(raw: String): String {
            val trimmed = raw.trim()
            val withScheme = if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                trimmed
            } else {
                "http://$trimmed"
            }
            return if (withScheme.endsWith("/")) withScheme else "$withScheme/"
        }
    }
}
