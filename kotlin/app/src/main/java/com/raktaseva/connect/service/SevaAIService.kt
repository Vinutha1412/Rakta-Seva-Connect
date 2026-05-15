package com.raktaseva.connect.service

import com.google.ai.client.generativeai.GenerativeModel
import com.google.ai.client.generativeai.type.content

class SevaAIService(apiKey: String) {
    private val model = GenerativeModel(
        modelName = "gemini-1.5-flash",
        apiKey = apiKey
    )

    suspend fun getChatResponse(userPrompt: String, language: String): String {
        val systemPrompt = """
            You are Seva AI, for the "Rakta-Seva Connect" app. 
            Language: $language.
            Rules: Use a compassionate tone. Remind users of the 90-day donation rule for safety.
            User asked: $userPrompt
        """.trimIndent()
        
        val response = model.generateContent(systemPrompt)
        return response.text ?: "I am having trouble connecting. Please try again."
    }
}
