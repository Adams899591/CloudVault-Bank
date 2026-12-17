import { Stack } from "expo-router";
import "../global.css"; // Note:    This should always be on your layout
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { UserContext } from "../context/UserContext";
import { SafeAreaProvider} from "react-native-safe-area-context";
import * as Updates from 'expo-updates';
import TopLoader from "../components/TopLoader";
import { checkForAppUpdate } from "../updates/inAppUpdate";

export default function RootLayout() {

  const onCheckForUpdates = async () => {
    // Skip checking if running locally in development
    if (__DEV__) return;
    try {
      // 1. Check if a new update exists on the server
      const update = await Updates.checkForUpdateAsync();

      if (update.isAvailable) {
        // 2. Download the update if available
        await Updates.fetchUpdateAsync();
        
        // 3. Restart the app to load the new update
        await Updates.reloadAsync();
      } else {
        // alert('No new updates available.');
      }
    } catch (error) {
      // Handle error (e.g., device is offline)
      // alert(`Error fetching latest update: ${error.message}`);
    }
  };


  useEffect(() => {
    onCheckForUpdates();
  }, []);




  // inside your root layout component:
  useEffect(() => {
    checkForAppUpdate();
  }, []);


    const [user, setUser] = useState(null);


  // Load user data from AsyncStorage when the app starts
  useEffect(() => {
    // Check for stored user data when the app starts
    const loadUser = async () => {
      try {
          const savedUser = await AsyncStorage.getItem("user");
        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (e) {
        console.error("Failed to load user from storage", e);
      }
    };
    loadUser();
  }, []);


  return (
  
    
    <UserContext.Provider value={{ user, setUser }}>
       <SafeAreaProvider> 
           <Stack screenOptions={{headerShown: false}} />
            <TopLoader />
        </SafeAreaProvider> 
     </UserContext.Provider>
   
  
  );
}
