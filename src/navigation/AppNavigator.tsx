import React, { useState } from 'react';
import { View } from 'react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { SideDrawer } from '../components/SideDrawer';

/**
 * Main Navigation Component
 * Handles side drawer and screen navigation
 */
export const AppNavigator: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState('Home');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleMenuPress = () => {
    setIsDrawerOpen(true);
  };

  const handleNavigate = (screen: string) => {
    setCurrentScreen(screen);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Current Screen */}
      <HomeScreen onMenuPress={handleMenuPress} />

      {/* Side Drawer */}
      <SideDrawer
        isVisible={isDrawerOpen}
        onClose={handleDrawerClose}
        onNavigate={handleNavigate}
        currentScreen={currentScreen}
      />
    </View>
  );
};
