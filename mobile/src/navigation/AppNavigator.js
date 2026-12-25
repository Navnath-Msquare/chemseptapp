import React from 'react';
import { View, Text, Image, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import { isHrOrAdminRole } from '../utils/role';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import EmployeesScreen from '../screens/EmployeesScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import LeaveScreen from '../screens/LeaveScreen';
import NoticeScreen from '../screens/NoticeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PayrollScreen from '../screens/PayrollScreen';
import CompanyInfoScreen from '../screens/CompanyInfoScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Header Title with ChemSepT Brand Logo Component
function BrandHeaderTitle({ title }) {
  return (
    <View style={styles.headerTitleWrap}>
      <View style={styles.headerLogoBadge}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.headerLogo}
          resizeMode="contain"
        />
      </View>
      <View>
        <Text style={styles.headerBrandText}>
          Chem<Text style={{ color: COLORS.cyan }}>SepT</Text>
        </Text>
        {title && <Text style={styles.headerSubText}>{title}</Text>}
      </View>
    </View>
  );
}

function MainTabs() {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Staff') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'Attendance') {
            iconName = focused ? 'finger-print' : 'finger-print-outline';
          } else if (route.name === 'Leaves') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'Notices') {
            iconName = focused ? 'megaphone' : 'megaphone-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={21} color={color} />;
        },
        tabBarActiveTintColor: COLORS.cyan,
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          backgroundColor: '#071324',
          borderTopColor: 'rgba(255,255,255,0.08)',
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
        headerStyle: {
          backgroundColor: '#071324',
          shadowColor: '#000',
          shadowOpacity: 0.15,
          elevation: 4,
        },
        headerTintColor: '#ffffff',
        headerTitleAlign: 'left',
      })}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          headerTitle: () => (
            <BrandHeaderTitle title={isHrAdmin ? 'HR & Operations Hub' : 'Operations Hub'} />
          ),
        }}
      />
      {isHrAdmin && (
        <Tab.Screen
          name="Staff"
          component={EmployeesScreen}
          options={{
            tabBarLabel: 'Staff',
            headerTitle: () => <BrandHeaderTitle title="Employee Management" />,
          }}
        />
      )}
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          tabBarLabel: isHrAdmin ? 'Attend' : 'Attendance',
          headerTitle: () => (
            <BrandHeaderTitle title={isHrAdmin ? 'Team & Face Attendance' : 'Face & Biometric Attendance'} />
          ),
        }}
      />
      <Tab.Screen
        name="Leaves"
        component={LeaveScreen}
        options={{
          headerTitle: () => <BrandHeaderTitle title="Leave Portal" />,
        }}
      />
      <Tab.Screen
        name="Notices"
        component={NoticeScreen}
        options={{
          headerTitle: () => <BrandHeaderTitle title="Company Circulars" />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          headerTitle: () => <BrandHeaderTitle title="My Account" />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  // Reload / Startup Splash Screen with ChemSepT Logo
  if (loading) {
    return (
      <View style={styles.splash}>
        <View style={styles.splashCard}>
          <View style={styles.splashLogoBadge}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.splashLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.splashBrand}>
            Chem<Text style={{ color: COLORS.cyan }}>SepT</Text>
          </Text>
          <Text style={styles.splashSub}>Engineering Solutions</Text>
          <Text style={styles.splashTagline}>Mass Transfer & Chemical Separation</Text>
          <ActivityIndicator size="small" color={COLORS.cyan} style={{ marginTop: 24 }} />
        </View>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="Payroll"
              component={PayrollScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: '#071324' },
                headerTintColor: '#ffffff',
                headerTitle: () => <BrandHeaderTitle title="Payroll & Staff Khata" />,
              }}
            />
            <Stack.Screen
              name="CompanyInfo"
              component={CompanyInfoScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: '#071324' },
                headerTintColor: '#ffffff',
                headerTitle: () => <BrandHeaderTitle title="Company Information" />,
              }}
            />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#071324',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  splashCard: {
    alignItems: 'center',
  },
  splashLogoBadge: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 2,
    borderColor: 'rgba(6, 182, 212, 0.4)',
  },
  splashLogo: {
    width: 70,
    height: 70,
  },
  splashBrand: {
    fontSize: 30,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  splashSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  splashTagline: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 6,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerLogoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  headerLogo: {
    width: 26,
    height: 26,
  },
  headerBrandText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  headerSubText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
});
