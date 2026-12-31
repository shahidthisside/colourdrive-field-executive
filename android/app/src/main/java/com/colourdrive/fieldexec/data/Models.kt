package com.colourdrive.fieldexec.data

import com.google.gson.annotations.SerializedName

data class LoginRequest(
    val email: String,
    val password: String,
)

data class LoginResponse(
    val token: String,
    val user: User,
)

data class User(
    val id: String,
    val name: String,
    val email: String,
    val phone: String?,
    val employeeCode: String?,
    val region: String?,
    val joinedOn: String?,
)

data class MeResponse(val user: User)

data class SimpleResponse(val ok: Boolean)

data class DashboardResponse(
    val executive: User,
    val date: String,
    val stats: DashboardStats,
    val todaysVisits: List<TodayVisit>,
    val recentVisits: List<VisitSummary>,
)

data class DashboardStats(
    val scheduledToday: Int,
    val completedToday: Int,
    val pendingToday: Int,
    val totalCustomers: Int,
    val converted: Int,
    val quotesSharedToday: Int,
)

data class TodayVisit(
    val id: String,
    val name: String,
    val area: String,
    val requirement: String,
    val status: String,
    val priority: String,
    val scheduledAt: String,
    val quoteAmount: Double?,
)

data class Customer(
    val id: String,
    val name: String,
    val phone: String,
    val address: String,
    val area: String,
    val city: String,
    @SerializedName("propertyType") val propertyType: String,
    val requirement: String,
    val estimatedSqft: Int,
    val quoteAmount: Double?,
    val status: String,
    val priority: String,
    val scheduledAt: String,
    val notes: String?,
    val lastVisitAt: String?,
)

data class Visit(
    val id: String,
    val customerId: String,
    val outcome: String,
    val notes: String?,
    val durationMinutes: Int,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val locationAccuracy: Double? = null,
    val checkedInAt: String,
)

data class VisitSummary(
    val id: String,
    val customerId: String,
    val customerName: String,
    val customerArea: String,
    val outcome: String,
    val notes: String?,
    val durationMinutes: Int,
    val checkedInAt: String,
)

data class CustomerListResponse(
    val total: Int,
    val count: Int,
    val customers: List<Customer>,
)

data class CustomerDetailResponse(
    val customer: Customer,
    val visits: List<Visit>,
)

data class LogVisitRequest(
    val outcome: String,
    val notes: String?,
    val durationMinutes: Int,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val locationAccuracy: Double? = null,
)

data class LogVisitResponse(
    val visit: Visit,
    val customer: Customer,
)
