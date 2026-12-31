package com.colourdrive.fieldexec.ui.customers

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.Customer
import com.colourdrive.fieldexec.databinding.ItemCustomerBinding
import com.colourdrive.fieldexec.ui.common.formatRupees
import com.colourdrive.fieldexec.ui.common.initialsOf
import com.colourdrive.fieldexec.ui.common.statusBackground
import com.colourdrive.fieldexec.ui.common.statusColor
import com.colourdrive.fieldexec.ui.common.statusLabel

class CustomerAdapter(
    private val onClick: (Customer) -> Unit,
) : ListAdapter<Customer, CustomerAdapter.ViewHolder>(DIFF) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val binding = ItemCustomerBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class ViewHolder(private val binding: ItemCustomerBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(customer: Customer) {
            val context = binding.root.context
            binding.tvInitials.text = initialsOf(customer.name)
            binding.tvName.text = customer.name
            binding.tvMeta.text = context.getString(R.string.customer_meta, customer.area, customer.requirement)
            binding.tvQuote.text = formatRupees(customer.quoteAmount)

            binding.tvStatus.text = statusLabel(customer.status)
            binding.tvStatus.setTextColor(ContextCompat.getColor(context, statusColor(customer.status)))
            binding.tvStatus.backgroundTintList =
                ContextCompat.getColorStateList(context, statusBackground(customer.status))

            binding.root.setOnClickListener { onClick(customer) }
        }
    }

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<Customer>() {
            override fun areItemsTheSame(oldItem: Customer, newItem: Customer) = oldItem.id == newItem.id
            override fun areContentsTheSame(oldItem: Customer, newItem: Customer) = oldItem == newItem
        }
    }
}
