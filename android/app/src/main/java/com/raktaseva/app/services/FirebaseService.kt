package com.raktaseva.app.services

import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ktx.toObject
import com.raktaseva.app.models.BloodRequest
import com.raktaseva.app.models.UserProfile
import kotlinx.coroutines.tasks.await

class FirebaseService {
    private val db = FirebaseFirestore.getInstance()

    suspend fun getUserProfile(uid: String): UserProfile? {
        return try {
            db.collection("users").document(uid).get().await().toObject<UserProfile>()
        } catch (e: Exception) {
            null
        }
    }

    suspend fun saveUserProfile(profile: UserProfile) {
        db.collection("users").document(profile.uid).set(profile).await()
    }

    suspend fun getActiveRequests(): List<BloodRequest> {
        return try {
            db.collection("requests")
                .whereEqualTo("status", "OPEN")
                .get()
                .await()
                .documents
                .mapNotNull { itr -> itr.toObject<BloodRequest>()?.copy(id = itr.id) }
        } catch (e: Exception) {
            emptyList()
        }
    }

    suspend fun createBloodRequest(request: BloodRequest) {
        db.collection("requests").add(request).await()
    }

    suspend fun acceptRequest(requestId: String, userUid: String) {
        val docRef = db.collection("requests").document(requestId)
        db.runTransaction { transaction ->
            val snapshot = transaction.get(docRef)
            val acceptedBy = snapshot.get("acceptedBy") as? MutableList<String> ?: mutableListOf()
            if (!acceptedBy.contains(userUid)) {
                acceptedBy.add(userUid)
                transaction.update(docRef, "acceptedBy", acceptedBy)
            }
        }.await()
    }
}
