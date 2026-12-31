package com.colourdrive.fieldexec.data

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface ApiService {

    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @GET("api/auth/me")
    suspend fun me(): MeResponse

    @POST("api/auth/logout")
    suspend fun logout(): SimpleResponse

    @GET("api/dashboard")
    suspend fun dashboard(): DashboardResponse

    @GET("api/customers")
    suspend fun customers(
        @Query("q") query: String? = null,
        @Query("status") status: String? = null,
    ): CustomerListResponse

    @GET("api/customers/{id}")
    suspend fun customer(@Path("id") id: String): CustomerDetailResponse

    @POST("api/customers/{id}/visits")
    suspend fun logVisit(
        @Path("id") id: String,
        @Body body: LogVisitRequest,
    ): LogVisitResponse
}
