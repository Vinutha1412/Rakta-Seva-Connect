package com.raktaseva.connect.model

import com.google.firebase.Timestamp
import com.google.firebase.firestore.GeoPoint

data class UserProfile(
    val uid: String = "",
    val name: String = "",
    val bloodGroup: String = "",
    val location: GeoPoint? = null,
    val lastDonationDate: Timestamp? = null,
    val availabilityStatus: Boolean = true,
    val preferredPlace: String = "",
    val preferredTime: String = "",
    val language: String = "en",
    val phoneNumber: String = ""
) {
    fun isEligible(): Boolean {
        if (lastDonationDate == null) return true
        val ninetyDaysMillis = 90L * 24 * 60 * 60 * 1000
        return (System.currentTimeMillis() - lastDonationDate.toDate().time) > ninetyDaysMillis
    }
}

data class BloodRequest(
    val id: String = "",
    val requesterUid: String = "",
    val requesterName: String = "",
    val bloodGroup: String = "",
    val hospitalName: String = "",
    val location: GeoPoint? = null,
    val urgency: String = "NORMAL", // HIGH, NORMAL
    val status: String = "OPEN", // OPEN, CLOSED, FULFILLED
    val createdAt: Timestamp? = null,
    val acceptedBy: List<String> = emptyList()
)
