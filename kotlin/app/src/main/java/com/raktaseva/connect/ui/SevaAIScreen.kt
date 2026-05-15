package com.raktaseva.connect.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.raktaseva.connect.service.SevaAIService
import kotlinx.coroutines.launch

data class ChatMessage(val content: String, val isUser: Boolean)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SevaAIScreen(aiService: SevaAIService) {
    var inputText by remember { mutableStateOf("") }
    val messages = remember { mutableStateListOf(ChatMessage("Hello! I am Seva AI. How can I help you today?", false)) }
    val scope = rememberCoroutineScope()
    val isLoading = remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().background(Color(0xFFF8FAFC))) {
        TopAppBar(
            title = { Text("SEVA AI", fontWeight = FontWeight.Black, fontSize = 18.sp) },
            colors = TopAppBarDefaults.topAppBarColors(containerColor = Color(0xFF1E293B), titleContentColor = Color.White)
        )

        LazyColumn(
            modifier = Modifier.weight(1f).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(messages) { message ->
                ChatBubble(message)
            }
            if (isLoading.value) {
                item {
                    Text("Seva AI is thinking...", fontSize = 12.sp, color = Color.Gray, modifier = Modifier.padding(8.dp))
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            TextField(
                value = inputText,
                onValueChange = { inputText = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Ask about blood donation...") },
                shape = RoundedCornerShape(24.dp),
                colors = TextFieldDefaults.colors(
                    focusedIndicatorColor = Color.Transparent,
                    unfocusedIndicatorColor = Color.Transparent
                )
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (inputText.isNotBlank()) {
                        val userMsg = inputText
                        messages.add(ChatMessage(userMsg, true))
                        inputText = ""
                        isLoading.value = true
                        scope.launch {
                            val response = aiService.getChatResponse(userMsg, "English")
                            messages.add(ChatMessage(response, false))
                            isLoading.value = false
                        }
                    }
                },
                enabled = !isLoading.value,
                modifier = Modifier.background(Color(0xFFDC2626), RoundedCornerShape(50))
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send", tint = Color.White)
            }
        }
    }
}

@Composable
fun ChatBubble(message: ChatMessage) {
    val alignment = if (message.isUser) Alignment.CenterEnd else Alignment.CenterStart
    val bgColor = if (message.isUser) Color(0xFFDC2626) else Color.White
    val txtColor = if (message.isUser) Color.White else Color(0xFF1E293B)

    Box(modifier = Modifier.fillMaxWidth(), contentAlignment = alignment) {
        Surface(
            color = bgColor,
            shape = RoundedCornerShape(
                topStart = 16.dp,
                topEnd = 16.dp,
                bottomStart = if (message.isUser) 16.dp else 0.dp,
                bottomEnd = if (message.isUser) 0.dp else 16.dp
            ),
            tonalElevation = 2.dp,
            shadowElevation = 1.dp
        ) {
            Text(
                text = message.content,
                modifier = Modifier.padding(12.dp),
                color = txtColor,
                fontSize = 14.sp
            )
        }
    }
}
