package com.colourdrive.fieldexec.ui.dashboard

import android.content.Intent
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.ApiClient
import com.colourdrive.fieldexec.data.DashboardResponse
import com.colourdrive.fieldexec.data.SessionManager
import com.colourdrive.fieldexec.databinding.ActivityDashboardBinding
import com.colourdrive.fieldexec.ui.common.apiErrorMessage
import com.colourdrive.fieldexec.ui.common.isUnauthorized
import com.colourdrive.fieldexec.ui.common.toast
import com.colourdrive.fieldexec.ui.common.visibleIf
import com.colourdrive.fieldexec.ui.customers.CustomerDetailActivity
import com.colourdrive.fieldexec.ui.customers.CustomerListActivity
import com.colourdrive.fieldexec.ui.login.LoginActivity
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch
import java.util.Calendar

class DashboardActivity : AppCompatActivity() {

    private lateinit var binding: ActivityDashboardBinding
    private lateinit var session: SessionManager

    private val todayAdapter = TodayVisitAdapter { visit ->
        openCustomer(visit.id)
    }

    private val recentAdapter = RecentVisitAdapter { visit ->
        openCustomer(visit.customerId)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityDashboardBinding.inflate(layoutInflater)
        setContentView(binding.root)

        session = SessionManager(this)
        if (!session.isLoggedIn()) {
            goToLogin()
            return
        }

        binding.rvTodaysVisits.layoutManager = LinearLayoutManager(this)
        binding.rvTodaysVisits.adapter = todayAdapter
        binding.rvRecentVisits.layoutManager = LinearLayoutManager(this)
        binding.rvRecentVisits.adapter = recentAdapter

        binding.tvGreeting.text = getString(R.string.dashboard_greeting, greetingForNow(), firstName())
        binding.tvSubtitle.text = listOfNotNull(session.employeeCode, session.region).joinToString(" · ")

        binding.swipeRefresh.setOnRefreshListener { loadDashboard() }
        binding.btnAllCustomers.setOnClickListener {
            startActivity(Intent(this, CustomerListActivity::class.java))
        }
        binding.btnLogout.setOnClickListener { confirmLogout() }
    }

    override fun onResume() {
        super.onResume()
        loadDashboard()
    }

    private fun loadDashboard() {
        binding.progress.visibleIf(true)

        lifecycleScope.launch {
            try {
                val api = ApiClient.create(session)
                render(api.dashboard())
            } catch (error: Throwable) {
                if (isUnauthorized(error)) {
                    signOutLocally()
                } else {
                    toast(apiErrorMessage(error))
                }
            } finally {
                binding.progress.visibleIf(false)
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }

    private fun render(data: DashboardResponse) {
        binding.tvScheduledValue.text = data.stats.scheduledToday.toString()
        binding.tvCompletedValue.text = data.stats.completedToday.toString()
        binding.tvPendingValue.text = data.stats.pendingToday.toString()
        binding.tvConvertedValue.text = data.stats.converted.toString()

        todayAdapter.submitList(data.todaysVisits)
        binding.tvEmptyRoute.visibleIf(data.todaysVisits.isEmpty())

        recentAdapter.submitList(data.recentVisits)
        binding.tvEmptyRecent.visibleIf(data.recentVisits.isEmpty())
    }

    private fun confirmLogout() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.logout_title)
            .setMessage(R.string.logout_message)
            .setNegativeButton(R.string.cancel, null)
            .setPositiveButton(R.string.logout) { _, _ -> logout() }
            .show()
    }

    private fun logout() {
        lifecycleScope.launch {
            runCatching { ApiClient.create(session).logout() }
            signOutLocally()
        }
    }

    private fun signOutLocally() {
        session.clear()
        goToLogin()
    }

    private fun goToLogin() {
        startActivity(
            Intent(this, LoginActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            }
        )
        finish()
    }

    private fun openCustomer(customerId: String) {
        startActivity(CustomerDetailActivity.intent(this, customerId))
    }

    private fun firstName(): String = session.userName?.substringBefore(" ") ?: getString(R.string.executive_fallback)

    private fun greetingForNow(): String {
        return when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) {
            in 0..11 -> getString(R.string.greeting_morning)
            in 12..16 -> getString(R.string.greeting_afternoon)
            else -> getString(R.string.greeting_evening)
        }
    }
}
