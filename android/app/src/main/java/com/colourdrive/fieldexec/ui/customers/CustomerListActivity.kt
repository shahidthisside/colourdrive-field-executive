package com.colourdrive.fieldexec.ui.customers

import android.app.Activity
import android.os.Bundle
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.ApiClient
import com.colourdrive.fieldexec.data.SessionManager
import com.colourdrive.fieldexec.databinding.ActivityCustomerListBinding
import com.colourdrive.fieldexec.ui.common.apiErrorMessage
import com.colourdrive.fieldexec.ui.common.hideKeyboard
import com.colourdrive.fieldexec.ui.common.isUnauthorized
import com.colourdrive.fieldexec.ui.common.toast
import com.colourdrive.fieldexec.ui.common.visibleIf
import com.colourdrive.fieldexec.ui.login.LoginActivity
import com.google.android.material.chip.ChipGroup
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class CustomerListActivity : AppCompatActivity() {

    private lateinit var binding: ActivityCustomerListBinding
    private lateinit var session: SessionManager
    private val adapter = CustomerAdapter { customer -> openDetail(customer.id) }

    private var selectedStatus = "all"
    private var searchJob: Job? = null

    private val detailLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) load()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCustomerListBinding.inflate(layoutInflater)
        setContentView(binding.root)

        session = SessionManager(this)
        if (!session.isLoggedIn()) {
            goToLogin()
            return
        }

        binding.rvCustomers.layoutManager = LinearLayoutManager(this)
        binding.rvCustomers.adapter = adapter

        binding.btnBack.setOnClickListener { finish() }

        binding.etSearch.doAfterTextChanged {
            searchJob?.cancel()
            searchJob = lifecycleScope.launch {
                delay(300) // debounce so we do not hit the API on every keystroke
                load()
            }
        }

        binding.chipGroup.setOnCheckedStateChangeListener(ChipGroup.OnCheckedStateChangeListener { _, checkedIds ->
            selectedStatus = when (checkedIds.firstOrNull()) {
                R.id.chipPending -> "pending"
                R.id.chipVisited -> "visited"
                R.id.chipFollowUp -> "follow_up"
                R.id.chipConverted -> "converted"
                else -> "all"
            }
            load()
        })

        binding.swipeRefresh.setOnRefreshListener { load() }
        load()
    }

    private fun load() {
        if (!session.isLoggedIn()) {
            goToLogin()
            return
        }

        binding.progress.visibleIf(true)
        val query = binding.etSearch.text?.toString()?.trim().orEmpty()

        lifecycleScope.launch {
            try {
                val api = ApiClient.create(session)
                val response = api.customers(
                    query = query.ifBlank { null },
                    status = selectedStatus.takeIf { it != "all" },
                )
                adapter.submitList(response.customers)
                binding.tvResultCount.text = resources.getQuantityString(
                    R.plurals.customer_count,
                    response.total,
                    response.total,
                )
                binding.tvEmpty.visibleIf(response.customers.isEmpty())
                binding.tvEmpty.text = if (query.isBlank() && selectedStatus == "all") {
                    getString(R.string.empty_customers)
                } else {
                    getString(R.string.empty_search)
                }
            } catch (error: Throwable) {
                if (isUnauthorized(error)) {
                    goToLogin()
                } else {
                    toast(apiErrorMessage(error))
                }
            } finally {
                binding.progress.visibleIf(false)
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }

    private fun openDetail(customerId: String) {
        hideKeyboard()
        detailLauncher.launch(CustomerDetailActivity.intent(this, customerId))
    }

    private fun goToLogin() {
        session.clear()
        startActivity(
            android.content.Intent(this, LoginActivity::class.java).apply {
                flags = android.content.Intent.FLAG_ACTIVITY_NEW_TASK or android.content.Intent.FLAG_ACTIVITY_CLEAR_TASK
            }
        )
        finish()
    }
}
