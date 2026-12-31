package com.colourdrive.fieldexec.ui.customers

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.colourdrive.fieldexec.R
import com.colourdrive.fieldexec.data.Visit
import com.colourdrive.fieldexec.databinding.ItemVisitHistoryBinding
import com.colourdrive.fieldexec.ui.common.formatDateTime
import com.colourdrive.fieldexec.ui.common.outcomeLabel
import com.colourdrive.fieldexec.ui.common.visibleIf

class VisitHistoryAdapter : ListAdapter<Visit, VisitHistoryAdapter.ViewHolder>(DIFF) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val binding = ItemVisitHistoryBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class ViewHolder(private val binding: ItemVisitHistoryBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(visit: Visit) {
            val context = binding.root.context
            binding.tvOutcome.text = outcomeLabel(visit.outcome)
            binding.tvWhen.text = context.getString(
                R.string.visit_when,
                formatDateTime(visit.checkedInAt),
                visit.durationMinutes,
            )
            binding.tvNotes.text = visit.notes.orEmpty()
            binding.tvNotes.visibleIf(!visit.notes.isNullOrBlank())

            val latitude = visit.latitude
            val longitude = visit.longitude
            if (latitude != null && longitude != null) {
                binding.tvLocation.text = context.getString(R.string.location_on_visit, latitude, longitude)
                binding.tvLocation.visibleIf(true)
            } else {
                binding.tvLocation.visibleIf(false)
            }
        }
    }

    companion object {
        private val DIFF = object : DiffUtil.ItemCallback<Visit>() {
            override fun areItemsTheSame(oldItem: Visit, newItem: Visit) = oldItem.id == newItem.id
            override fun areContentsTheSame(oldItem: Visit, newItem: Visit) = oldItem == newItem
        }
    }
}
