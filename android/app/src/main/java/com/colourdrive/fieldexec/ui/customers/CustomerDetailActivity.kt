package com.colourdrive.fieldexec.ui.customers

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.LayoutInflater
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.ApiClient
import com.colourdrive.fieldexec.data.Customer
import com.colourdrive.fieldexec.data.LogVisitRequest
import com.colourdrive.fieldexec.data.SessionManager
import com.colourdrive.fieldexec.databinding.ActivityCustomerDetailBinding
import com.colourdrive.fieldexec.databinding.DialogLogVisitBinding
import com.colourdrive.fieldexec.ui.common.apiErrorMessage
import com.colourdrive.fieldexec.ui.common.formatRupees
import com.colourdrive.fieldexec.ui.common.isUnauthorized
import com.colourdrive.fieldexec.ui.common.priorityLabel
import com.colourdrive.fieldexec.ui.common.statusBackground
import com.colourdrive.fieldexec.ui.common.statusColor
import com.colourdrive.fieldexec.ui.common.statusLabel
import com.colourdrive.fieldexec.ui.common.toast
import com.colourdrive.fieldexec.ui.common.visibleIf
import com.colourdrive.fieldexec.ui.login.LoginActivity
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch

class CustomerDetailActivity : AppCompatActivity() {

    private lateinit var binding: ActivityCustomerDetailBinding
    private lateinit var session: SessionManager
    private val visitAdapter = VisitHistoryAdapter()

    private var customerId: String = ""
    private var currentCustomer: Customer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCustomerDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)

        session = SessionManager(this)
        customerId = intent.getStringExtra(EXTRA_CUSTOMER_ID).orEmpty()

        if (!session.isLoggedIn() || customerId.isBlank()) {
            finish()
            return
        }

        binding.rvVisits.layoutManager = LinearLayoutManager(this)
        binding.rvVisits.adapter = visitAdapter

        binding.btnBack.setOnClickListener { finish() }
        binding.btnLogVisit.setOnClickListener { showLogVisitDialog() }
        binding.swipeRefresh.setOnClickListener { }
        binding.swipeRefresh.setOnRefreshListener { load() }

        load()
    }

    private fun load() {
        binding.progress.visibleIf(true)

        lifecycleScope.launch {
            try {
                val api = ApiClient.create(session)
                val response = api.customer(customerId)
                currentCustomer = response.customer
                render(response.customer)
                visitAdapter.submitList(response.visits)
                binding.tvEmptyVisits.visibleIf(response.visits.isEmpty())
            } catch (error: Throwable) {
                if (isUnauthorized(error)) {
                    session.clear()
                    startActivity(
                        Intent(this@CustomerDetailActivity, LoginActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                        }
                    )
                    finish()
                } else {
                    toast(apiErrorMessage(error))
                }
            } finally {
                binding.progress.visibleIf(false)
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }

    private fun render(customer: Customer) {
        binding.tvName.text = customer.name
        binding.tvStatus.text = statusLabel(customer.status)
        binding.tvStatus.setTextColor(ContextCompat.getColor(this, statusColor(customer.status)))
        binding.tvStatus.backgroundTintList =
            ContextCompat.getColorStateList(this, statusBackground(customer.status))

        binding.tvPhone.text = customer.phone
        binding.tvAddress.text = getString(R.string.address_line, customer.address, customer.city)
        binding.tvProperty.text = customer.propertyType
        binding.tvRequirement.text = customer.requirement
        binding.tvSqft.text = getString(R.string.sqft_value, customer.estimatedSqft)
        binding.tvQuote.text = formatRupees(customer.quoteAmount)
        binding.tvPriority.text = priorityLabel(customer.priority)
        binding.tvScheduled.text = com.colourdrive.fieldexec.ui.common.formatDateTime(customer.scheduledAt)

        val notes = customer.notes.orEmpty()
        binding.tvNotes.text = notes
        binding.tvNotes.visibleIf(notes.isNotBlank())

        binding.btnCall.setOnClickListener {
            startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${customer.phone.replace(" ", "")}")))
        }
        binding.btnMap.setOnClickListener {
            val query = Uri.encode("${customer.address}, ${customer.city}")
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=$query")))
        }
    }

    private fun showLogVisitDialog() {
        val dialogBinding = DialogLogVisitBinding.inflate(LayoutInflater.from(this))
        val dialog = MaterialAlertDialogBuilder(this)
            .setTitle(R.string.log_visit_title)
            .setView(dialogBinding.root)
            .setNegativeButton(R.string.cancel, null)
            .setPositiveButton(R.string.save_visit, null)
            .create()

        dialog.setOnShowListener {
            dialog.getButton(androidx.appcompat.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val outcome = when (dialogBinding.rgOutcome.checkedRadioButtonId) {
                    R.id.rbQuoteShared -> "quote_shared"
                    R.id.rbFollowUp -> "follow_up"
                    R.id.rbNotInterested -> "not_interested"
                    R.id.rbConverted -> "converted"
                    else -> null
                }

                if (outcome == null) {
                    dialogBinding.tvDialogError.visibleIf(true)
                    return@setOnClickListener
                }

                val duration = dialogBinding.etDuration.text?.toString()?.toIntOrNull() ?: 30
                submitVisit(dialog, outcome, dialogBinding.etNotes.text?.toString().orEmpty(), duration)
            }
        }

        dialog.show()
    }

    private fun submitVisit(
        dialog: androidx.appcompat.app.AlertDialog,
        outcome: String,
        notes: String,
        durationMinutes: Int,
    ) {
        lifecycleScope.launch {
            try {
                val api = ApiClient.create(session)
                api.logVisit(
                    customerId,
                    LogVisitRequest(
                        outcome = outcome,
                        notes = notes.ifBlank { null },
                        durationMinutes = durationMinutes,
                    ),
                )
                dialog.dismiss()
                setResult(Activity.RESULT_OK)
                toast(getString(R.string.visit_saved))
                load()
            } catch (error: Throwable) {
                toast(apiErrorMessage(error))
            }
        }
    }

    companion object {
        private const val EXTRA_CUSTOMER_ID = "customer_id"

        fun intent(context: Context, customerId: String): Intent =
            Intent(context, CustomerDetailActivity::class.java)
                .putExtra(EXTRA_CUSTOMER_ID, customerId)
    }
}
