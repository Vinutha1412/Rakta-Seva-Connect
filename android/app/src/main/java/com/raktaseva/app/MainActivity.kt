package com.raktaseva.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            RaktaSevaApp()
        }
    }
}

sealed class Screen(val route: String, val label: String, val icon: ImageVector) {
    object Dashboard : Screen("dashboard", "Dashboard", Icons.Default.Home)
    object Request : Screen("request", "Request", Icons.Default.Add)
    object Search : Screen("search", "Search", Icons.Default.Search)
    object Profile : Screen("profile", "Profile", Icons.Default.Person)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RaktaSevaApp() {
    val navController = rememberNavController()
    val items = listOf(Screen.Dashboard, Screen.Request, Screen.Search, Screen.Profile)

    Scaffold(
        bottomBar = {
            NavigationBar {
                val navBackStackEntry by navController.currentBackStackEntryAsState()
                val currentRoute = navBackStackEntry?.destination?.route
                items.forEach { screen ->
                    NavigationBarItem(
                        icon = { Icon(screen.icon, contentDescription = null) },
                        label = { Text(screen.label) },
                        selected = currentRoute == screen.route,
                        onClick = {
                            navController.navigate(screen.route) {
                                popUpTo(navController.graph.startDestinationId)
                                launchSingleTop = true
                            }
                        }
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(navController, startDestination = Screen.Dashboard.route, Modifier.padding(innerPadding)) {
            composable(Screen.Dashboard.route) { DashboardScreen() }
            composable(Screen.Request.route) { RequestBloodScreen() }
            composable(Screen.Search.route) { SearchDonorScreen() }
            composable(Screen.Profile.route) { ProfileScreen() }
        }
    }
}

@Composable
fun DashboardScreen() {
    Column {
        Text("Active Blood Requests", style = MaterialTheme.typography.headlineMedium)
        // Add LazyColumn for requests
    }
}

@Composable
fun RequestBloodScreen() {
    Column {
        Text("Request Emergency Blood", style = MaterialTheme.typography.headlineMedium)
        // Add Form fields
    }
}

@Composable
fun SearchDonorScreen() {
    Column {
        Text("Search Available Donors", style = MaterialTheme.typography.headlineMedium)
        // Add search filters
    }
}

@Composable
fun ProfileScreen() {
    Column {
        Text("Donor Profile", style = MaterialTheme.typography.headlineMedium)
        // Add profile inputs
    }
}
