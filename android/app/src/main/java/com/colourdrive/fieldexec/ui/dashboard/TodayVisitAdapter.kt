package com.colourdrive.fieldexec.ui.dashboard

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.TodayVisit
import com.colourdrive.fieldexec.databinding.ItemDashboardVisitBinding
import com.colourdrive.fieldexec.ui.common.formatRupees
import com.colourdrive.fieldexec.ui.common.formatTime
import com.colourdrive.fieldexec.ui.common.statusBackground
import com.colourdrive.fieldexec.ui.common.statusColor
import com.colourdrive.fieldexec.ui.common.statusLabel

class TodayVisitAdapter(
    private val onClick: (TodayVisit) -> Unit,
) : ListAdapter<TodayVisit, TodayVisitAdapter.ViewHolder>(DIFF) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val binding = ItemDashboardVisitBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class ViewHolder(private val binding: ItemDashboardVisitBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(visit: TodayVisit) {
            val context = binding.root.context
            binding.tvTime.text = formatTime(visit.scheduledAt)
            binding.tvName.text = visit.name
            binding.tvArea.text = context.getString(R.string.visit_meta, visit.area, visit.requirement)
            binding.tvQuote.text = formatRupees(visit.quoteAmount)

            binding.tvStatus.text = statusLabel(visit.status)
            binding.tvStatus.setTextColor(ContextCompat.getColor(context, statusColor(visit.status)))
            binding.tvStatus.background = ContextCompat.getDrawable(context, R.drawable.bg_status_pill)
            binding.tvStatus.backgroundTintList =
                ContextCompat.getColorStateList(context, statusBackground(visit.status))

            binding.root.setOnClickListener { onClick(visit) }
        }
    }

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<TodayVisit>() {
            override fun areItemsTheSame(oldItem: TodayVisit, newItem: TodayVisit) = oldItem.id == newItem.id
            override fun areContentsTheSame(oldItem: TodayVisit, newItem: TodayVisit) = oldItem == newItem
        }
    }
}
