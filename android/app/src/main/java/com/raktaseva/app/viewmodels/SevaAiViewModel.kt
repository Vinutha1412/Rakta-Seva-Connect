package com.raktaseva.app.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.ai.client.generativeai.GenerativeModel
import com.google.ai.client.generativeai.type.content
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

data class ChatMessage(val role: String, val content: String)

class SevaAiViewModel : ViewModel() {
    // Replace with your actual API Key from Google AI Studio
    private val generativeModel = GenerativeModel(
        modelName = "gemini-1.5-flash",
        apiKey = "YOUR_GEMINI_API_KEY"
    )

    private val _messages = MutableStateFlow(listOf(
        ChatMessage("assistant", "Hello! I am Seva AI. How can I help you today?")
    ))
    val messages: StateFlow<List<ChatMessage>> = _messages

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading

    fun sendMessage(text: String, language: String) {
        viewModelScope.launch {
            _messages.value = _messages.value + ChatMessage("user", text)
            _isLoading.value = true

            try {
                val systemPrompt = """
                    You are Seva AI, a helpful assistant for "Rakta-Seva Connect", a blood donation app.
                    Respond in $language. Keep it concise and compassionate.
                    90-day rule: Users must wait 3 months between donations.
                """.trimIndent()

                val result = generativeModel.generateContent(
                    content {
                        text(systemPrompt)
                        text(text)
                    }
                )
                
                result.text?.let { responseText ->
                    _messages.value = _messages.value + ChatMessage("assistant", responseText)
                }
            } catch (e: Exception) {
                _messages.value = _messages.value + ChatMessage("assistant", "Sorry, I'm having trouble connecting right now.")
            } finally {
                _isLoading.value = false
            }
        }
    }
}
