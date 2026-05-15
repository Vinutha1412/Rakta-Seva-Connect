package com.raktaseva.connect.service

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.GeoPoint
import com.raktaseva.connect.model.BloodRequest
import com.raktaseva.connect.model.UserProfile
import kotlin.math.*

class FirebaseManager {
    private val db = FirebaseFirestore.getInstance()
    private val auth = FirebaseAuth.getInstance()

    fun getCurrentUser() = auth.currentUser

    // Calculate distance between two GeoPoints in KM
    fun calculateDistance(point1: GeoPoint, point2: GeoPoint): Double {
        val lat1 = point1.latitude
        val lon1 = point1.longitude
        val lat2 = point2.latitude
        val lon2 = point2.longitude
        
        val r = 6371 // Earth radius in km
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2) * sin(dLat / 2) +
                cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) *
                sin(dLon / 2) * sin(dLon / 2)
        val c = 2 * atan2(sqrt(a), sqrt(1 - a))
        return r * c
    }

    // Filter requests within 10km
    fun getNearbyRequests(userProfile: UserProfile, callback: (List<BloodRequest>) -> Unit) {
        db.collection("requests")
            .whereEqualTo("status", "OPEN")
            .addSnapshotListener { snapshot, e ->
                if (e != null || snapshot == null) return@addSnapshotListener
                
                val userLoc = userProfile.location ?: return@addSnapshotListener
                val requests = snapshot.toObjects(BloodRequest::class.java)
                
                val nearby = requests.filter { req ->
                    val reqLoc = req.location ?: return@filter false
                    val distance = calculateDistance(userLoc, reqLoc)
                    distance <= 10.0 && req.bloodGroup == userProfile.bloodGroup
                }
                callback(nearby)
            }
    }
}
