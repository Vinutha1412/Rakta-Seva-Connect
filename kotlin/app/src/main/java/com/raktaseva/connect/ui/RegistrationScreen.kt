package com.raktaseva.connect.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.raktaseva.connect.model.UserProfile
import com.google.firebase.Timestamp

@Composable
fun RegistrationScreen(onSave: (UserProfile) -> Unit) {
    var name by remember { mutableStateOf("") }
    var bloodGroup by remember { mutableStateOf("O+") }
    var preferredPlace by remember { mutableStateOf("") }
    var preferredTime by remember { mutableStateOf("") }
    var availability by remember { mutableStateOf(true) }

    Column(modifier = Modifier.fillMaxSize().padding(24.dp)) {
        Text("Donor Profile", style = MaterialTheme.typography.headlineMedium)
        
        OutlinedTextField(
            value = name,
            onValueChange = { name = it },
            label = { Text("Full Name") },
            modifier = Modifier.fillMaxWidth()
        )
        
        Spacer(modifier = Modifier.height(16.dp))
        
        // Blood Group Selection (Simplified)
        Text("Blood Group: $bloodGroup")
        
        Spacer(modifier = Modifier.height(16.dp))

        OutlinedTextField(
            value = preferredPlace,
            onValueChange = { preferredPlace = it },
            label = { Text("Preferred Donation Place (Hospital)") },
            modifier = Modifier.fillMaxWidth()
        )

        OutlinedTextField(
            value = preferredTime,
            onValueChange = { preferredTime = it },
            label = { Text("Available Time (e.g. 5PM - 9PM)") },
            modifier = Modifier.fillMaxWidth()
        )

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Emergency Availability")
            Switch(checked = availability, onCheckedChange = { availability = it })
        }

        Spacer(modifier = Modifier.weight(1f))

        Button(
            onClick = {
                onSave(UserProfile(
                    name = name,
                    bloodGroup = bloodGroup,
                    preferredPlace = preferredPlace,
                    preferredTime = preferredTime,
                    availabilityStatus = availability
                ))
            },
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("SAVE PROFILE")
        }
    }
}
