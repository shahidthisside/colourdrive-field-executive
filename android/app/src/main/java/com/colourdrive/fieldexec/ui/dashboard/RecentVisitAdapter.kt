package com.colourdrive.fieldexec.ui.dashboard

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.VisitSummary
import com.colourdrive.fieldexec.databinding.ItemRecentVisitBinding
import com.colourdrive.fieldexec.ui.common.formatDateTime
import com.colourdrive.fieldexec.ui.common.outcomeLabel

class RecentVisitAdapter(
    private val onClick: (VisitSummary) -> Unit,
) : ListAdapter<VisitSummary, RecentVisitAdapter.ViewHolder>(DIFF) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val binding = ItemRecentVisitBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class ViewHolder(private val binding: ItemRecentVisitBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(visit: VisitSummary) {
            val context = binding.root.context
            binding.tvCustomer.text = visit.customerName
            binding.tvMeta.text = context.getString(R.string.recent_meta, visit.customerArea, visit.durationMinutes)
            binding.tvOutcome.text = outcomeLabel(visit.outcome)
            binding.tvWhen.text = formatDateTime(visit.checkedInAt)
            binding.root.setOnClickListener { onClick(visit) }
        }
    }

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<VisitSummary>() {
            override fun areItemsTheSame(oldItem: VisitSummary, newItem: VisitSummary) = oldItem.id == newItem.id
            override fun areContentsTheSame(oldItem: VisitSummary, newItem: VisitSummary) = oldItem == newItem
        }
    }
}
