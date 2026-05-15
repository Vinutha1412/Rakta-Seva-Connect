package com.raktaseva.connect.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.raktaseva.connect.model.BloodRequest
import com.raktaseva.connect.model.UserProfile

@Composable
fun DashboardScreen(profile: UserProfile, requests: List<BloodRequest>) {
    val scrollState = rememberScrollState()
    
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFF8FAFC))
            .verticalScroll(scrollState)
            .padding(16.dp)
    ) {
        Text(
            text = "Every Drop Counts",
            fontSize = 10.sp,
            fontWeight = FontWeight.Black,
            color = Color(0xFFDC2626),
            letterSpacing = 2.sp
        )
        Text(
            text = "Emergency Bridge",
            fontSize = 28.sp,
            fontWeight = FontWeight.Black,
            color = Color(0xFF1E293B)
        )

        Spacer(modifier = Modifier.height(20.dp))

        EligibilityCard(profile)

        Spacer(modifier = Modifier.height(16.dp))

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StatusMiniCard("Your Group", profile.bloodGroup, Modifier.weight(1f), Color(0xFFDC2626))
            StatusMiniCard("Nearby Alerts", requests.size.toString(), Modifier.weight(1f), Color(0xFF1E293B))
        }

        Spacer(modifier = Modifier.height(24.dp))

        Text(
            text = "LIVE ALERTS (10KM)",
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF64748B)
        )
        Spacer(modifier = Modifier.height(8.dp))

        if (requests.isEmpty()) {
            EmptyAlertsState()
        } else {
            requests.forEach { request ->
                EmergencyItem(request)
                Spacer(modifier = Modifier.height(12.dp))
            }
        }

        Spacer(modifier = Modifier.height(24.dp))
        
        HealthComplianceSection()
    }
}

@Composable
fun EligibilityCard(profile: UserProfile) {
    val isEligible = profile.isEligible()
    val bgColor = if (isEligible) Color(0xFF1E293B) else Color(0xFF0F172A)
    
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = bgColor),
        shape = RoundedCornerShape(24.dp)
    ) {
        Column(modifier = Modifier.padding(24.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(if (isEligible) Color.Green else Color.Red)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "BIOMETRIC STATUS",
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Black,
                    color = Color.White.copy(alpha = 0.5f),
                    letterSpacing = 1.sp
                )
            }
            Text(
                text = if (isEligible) "Operational" else "Restoring",
                fontSize = 32.sp,
                fontWeight = FontWeight.Black,
                color = if (isEligible) Color(0xFF4ADE80) else Color(0xFFF87171)
            )
            
            if (!isEligible) {
                Spacer(modifier = Modifier.height(16.dp))
                LinearProgressIndicator(
                    progress = 0.65f,
                    modifier = Modifier.fillMaxWidth().height(8.dp).clip(CircleShape),
                    color = Color(0xFFDC2626),
                    trackColor = Color.White.copy(alpha = 0.1f)
                )
                Text(
                    text = "90 days mandatory recovery protocol",
                    fontSize = 10.sp,
                    color = Color.Gray,
                    modifier = Modifier.padding(top = 8.dp)
                )
            }
        }
    }
}

@Composable
fun EmergencyItem(request: BloodRequest) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                Text(text = request.bloodGroup, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xFFDC2626))
                if (request.urgency == "HIGH") {
                    Surface(color = Color(0xFFDC2626), shape = RoundedCornerShape(8.dp)) {
                        Text(
                            text = "CRITICAL",
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                            color = Color.White,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
            Text(text = request.hospitalName, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Color(0xFF1E293B))
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = { /* Accept Logic */ },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text("I AM AVAILABLE", fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun StatusMiniCard(label: String, value: String, modifier: Modifier, color: Color) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(1.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(label.uppercase(), fontSize = 9.sp, fontWeight = FontWeight.Bold, color = Color.Gray)
            Text(value, fontSize = 24.sp, fontWeight = FontWeight.Black, color = color)
        }
    }
}

@Composable
fun HealthComplianceSection() {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(1.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text("HEALTH COMPLIANCE", fontSize = 10.sp, fontWeight = FontWeight.Black, color = Color.Gray)
            Spacer(modifier = Modifier.height(12.dp))
            listOf("Weight > 45kg", "No Major Surgery", "Normal BP").forEach { item ->
                Row(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(item, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    Icon(Icons.Default.CheckCircle, contentDescription = null, tint = Color(0xFF22C55E), modifier = Modifier.size(16.dp))
                }
            }
        }
    }
}

@Composable
fun EmptyAlertsState() {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(150.dp)
            .background(Color.White, RoundedCornerShape(16.dp)),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(Icons.Default.Notifications, contentDescription = null, tint = Color(0xFFE2E8F0), modifier = Modifier.size(48.dp))
            Text("No active requests nearby", fontSize = 12.sp, color = Color.Gray, fontWeight = FontWeight.Bold)
        }
    }
}
