package com.raktaseva.app.models

import java.util.Date

enum class BloodGroup {
    A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG;
    
    override fun toString(): String = when(this) {
        A_POS -> "A+"
        A_NEG -> "A-"
        B_POS -> "B+"
        B_NEG -> "B-"
        AB_POS -> "AB+"
        AB_NEG -> "AB-"
        O_POS -> "O+"
        O_NEG -> "O-"
    }
}

data class Location(
    val lat: Double = 0.0,
    val lng: Double = 0.0
)

data class UserProfile(
    val uid: String = "",
    val name: String = "",
    val bloodGroup: String = "O+",
    val location: Location = Location(),
    val lastDonationDate: String? = null,
    val availabilityStatus: Boolean = true,
    val preferredPlace: String? = null,
    val preferredTime: String? = null,
    val language: String = "en",
    val phoneNumber: String? = null,
    val fcmToken: String? = null
)

enum class Urgency { HIGH, NORMAL }
enum class RequestStatus { OPEN, CLOSED, FULFILLED }

data class BloodRequest(
    val id: String = "",
    val requesterUid: String = "",
    val requesterName: String = "",
    val bloodGroup: String = "O+",
    val hospitalName: String = "",
    val location: Location = Location(),
    val urgency: String = "NORMAL",
    val status: String = "OPEN",
    val createdAt: Date? = null,
    val acceptedBy: List<String> = emptyList()
)
