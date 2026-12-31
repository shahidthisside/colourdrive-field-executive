package com.colourdrive.fieldexec.ui.login

import android.content.Intent
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.ApiClient
import com.colourdrive.fieldexec.data.LoginRequest
import com.colourdrive.fieldexec.data.SessionManager
import com.colourdrive.fieldexec.databinding.ActivityLoginBinding
import com.colourdrive.fieldexec.ui.common.apiErrorMessage
import com.colourdrive.fieldexec.ui.common.hideKeyboard
import com.colourdrive.fieldexec.ui.common.visibleIf
import com.colourdrive.fieldexec.ui.dashboard.DashboardActivity
import kotlinx.coroutines.launch

class LoginActivity : AppCompatActivity() {

    private lateinit var binding: ActivityLoginBinding
    private lateinit var session: SessionManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityLoginBinding.inflate(layoutInflater)
        setContentView(binding.root)

        session = SessionManager(this)

        if (session.isLoggedIn()) {
            openDashboard()
            return
        }

        // Demo credentials are prefilled so a reviewer can sign in without hunting for them.
        binding.etEmail.setText(getString(R.string.demo_email))
        binding.etPassword.setText(getString(R.string.demo_password))
        binding.etServerUrl.setText(session.baseUrl)

        binding.btnLogin.setOnClickListener { signIn() }
    }

    private fun signIn() {
        hideKeyboard()

        val email = binding.etEmail.text?.toString()?.trim().orEmpty()
        val password = binding.etPassword.text?.toString().orEmpty()
        val serverUrl = binding.etServerUrl.text?.toString().orEmpty()

        if (email.isEmpty() || password.isEmpty()) {
            showError(getString(R.string.error_missing_credentials))
            return
        }
        if (serverUrl.isBlank()) {
            showError(getString(R.string.error_missing_server))
            return
        }

        session.baseUrl = serverUrl
        binding.etServerUrl.setText(session.baseUrl)
        setLoading(true)

        lifecycleScope.launch {
            try {
                val api = ApiClient.create(session)
                val response = api.login(LoginRequest(email = email, password = password))
                session.saveSession(response.token, response.user)
                openDashboard()
            } catch (error: Throwable) {
                showError(apiErrorMessage(error))
            } finally {
                setLoading(false)
            }
        }
    }

    private fun setLoading(loading: Boolean) {
        binding.progressBar.visibleIf(loading)
        binding.btnLogin.isEnabled = !loading
        binding.btnLogin.text = if (loading) {
            getString(R.string.signing_in)
        } else {
            getString(R.string.sign_in)
        }
        if (loading) binding.tvError.visibleIf(false)
    }

    private fun showError(message: String) {
        binding.tvError.text = message
        binding.tvError.visibleIf(true)
    }

    private fun openDashboard() {
        startActivity(Intent(this, DashboardActivity::class.java))
        finish()
    }
}
