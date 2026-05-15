package com.raktaseva.connect

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Face
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.raktaseva.connect.ui.*
import com.raktaseva.connect.model.UserProfile
import com.raktaseva.connect.service.FirebaseManager
import com.raktaseva.connect.service.SevaAIService

sealed class Screen(val route: String, val label: String, val icon: ImageVector) {
    object Dashboard : Screen("dashboard", "Home", Icons.Default.Home)
    object Search : Screen("search", "Search", Icons.Default.Search)
    object SevaAI : Screen("ai", "Seva AI", Icons.Default.Face)
    object Profile : Screen("profile", "Profile", Icons.Default.Person)
}

class MainActivity : ComponentActivity() {
    private val firebaseManager = FirebaseManager()
    private val aiService = SevaAIService("YOUR_GEMINI_API_KEY") 

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = lightColorScheme(
                    primary = androidx.compose.ui.graphics.Color(0xFFDC2626),
                    secondary = androidx.compose.ui.graphics.Color(0xFF1E293B)
                )
            ) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    MainApp(firebaseManager, aiService)
                }
            }
        }
    }
}

@Composable
fun MainApp(firebaseManager: FirebaseManager, aiService: SevaAIService) {
    val navController = rememberNavController()
    val currentUser = firebaseManager.getCurrentUser()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination

    val items = listOf(
        Screen.Dashboard,
        Screen.Search,
        Screen.SevaAI,
        Screen.Profile
    )

    Scaffold(
        bottomBar = {
            if (currentUser != null && currentDestination?.route != "auth") {
                NavigationBar(containerColor = androidx.compose.ui.graphics.Color.White) {
                    items.forEach { screen ->
                        NavigationBarItem(
                            icon = { Icon(screen.icon, contentDescription = null) },
                            label = { Text(screen.label) },
                            selected = currentDestination?.hierarchy?.any { it.route == screen.route } == true,
                            onClick = {
                                navController.navigate(screen.route) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        val startDestination = if (currentUser == null) "auth" else Screen.Dashboard.route

        NavHost(
            navController = navController, 
            startDestination = startDestination,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("auth") {
                AuthScreen(onSignIn = { navController.navigate(Screen.Dashboard.route) })
            }
            composable(Screen.Dashboard.route) {
                DashboardScreen(
                    profile = UserProfile(name = "User", bloodGroup = "O+"),
                    requests = emptyList()
                )
            }
            composable(Screen.Search.route) {
                SearchDonorScreen()
            }
            composable(Screen.SevaAI.route) {
                SevaAIScreen(aiService)
            }
            composable(Screen.Profile.route) {
                RegistrationScreen(onSave = { navController.navigate(Screen.Dashboard.route) })
            }
        }
    }
}
