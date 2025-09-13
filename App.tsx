/**
 * Design System Demo App
 * Shows all typography variants and layout components
 */

import React, { useState } from 'react'
import { ScrollView, StatusBar, Alert } from 'react-native'
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext'
import { 
  Typography, 
  Heading1, 
  Heading2, 
  Heading3, 
  BodyText, 
  SmallText, 
  Caption, 
  ErrorText, 
  SuccessText,
  LinkText 
} from './src/components/Typography/Typography'
import { 
  Layout, 
  Row, 
  Column, 
  Center, 
  Spacer, 
  Card, 
  Divider, 
  SafeLayout 
} from './src/components/Layout/Layout'
import { ResponsiveGrid, GridItem } from './src/components/Layout/Grid'
import { useResponsive } from './src/utils/designTokens'

/**
 * Demo data for the grid
 */
const demoProducts = [
  { id: 1, name: 'Fresh Apples', price: '$3.99', category: 'Fruits' },
  { id: 2, name: 'Organic Bananas', price: '$2.49', category: 'Fruits' },
  { id: 3, name: 'Whole Milk', price: '$4.29', category: 'Dairy' },
  { id: 4, name: 'Greek Yogurt', price: '$5.99', category: 'Dairy' },
  { id: 5, name: 'Sourdough Bread', price: '$3.49', category: 'Bakery' },
  { id: 6, name: 'Chocolate Cookies', price: '$4.99', category: 'Bakery' },
]

/**
 * Main App Content
 */
const AppContent: React.FC = () => {
  const { theme, isDarkMode, setThemeMode, themeMode } = useTheme()
  const responsive = useResponsive()
  const [likedItems, setLikedItems] = useState<number[]>([])
  
  const toggleLike = (itemId: number) => {
    setLikedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    )
  }
  
  const cycleTheme = () => {
    if (themeMode === 'light') {
      setThemeMode('dark')
    } else if (themeMode === 'dark') {
      setThemeMode('system')
    } else {
      setThemeMode('light')
    }
  }
  
  return (
    <>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      
      <SafeLayout>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Layout padding="lg">
            
            {/* Header Section */}
            <Card elevation="light" style={{ marginBottom: 24 }}>
              <Heading1 style={{ textAlign: 'center' }}>
                🎨 Design System Demo
              </Heading1>
              <Spacer size="sm" />
              <BodyText style={{ textAlign: 'center' }} color="textSecondary">
                Showcasing typography, layout, and responsive grid system
              </BodyText>
              
              <Spacer size="md" />
              
              {/* Theme Toggle Button */}
              <Center>
                <Card 
                  backgroundColor="primary" 
                  style={{ paddingHorizontal: 20, paddingVertical: 12 }}
                  onPress={cycleTheme}
                >
                  <Typography variant="button" color="white">
                    Theme: {themeMode} {isDarkMode ? '🌙' : '☀️'}
                  </Typography>
                </Card>
              </Center>
            </Card>
            
            {/* Device Info Card */}
            <Card elevation="light" style={{ marginBottom: 24 }}>
              <Heading3>📱 Device Information</Heading3>
              <Spacer size="sm" />
              <Row justify="space-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <SmallText>Screen: {responsive.screenType.toUpperCase()}</SmallText>
                <SmallText>Width: {responsive.width}px</SmallText>
                <SmallText>Orientation: {responsive.isLandscape ? 'Landscape' : 'Portrait'}</SmallText>
              </Row>
            </Card>
            
            {/* Typography Showcase */}
            <Card elevation="light" style={{ marginBottom: 24 }}>
              <Heading2>📝 Typography Scale</Heading2>
              <Spacer size="md" />
              
              <Heading1>Heading 1 - Page Title</Heading1>
              <Spacer size="xs" />
              <Heading2>Heading 2 - Section Title</Heading2>
              <Spacer size="xs" />
              <Heading3>Heading 3 - Subsection</Heading3>
              <Spacer size="xs" />
              <Typography variant="h4">Heading 4 - Card Title</Typography>
              <Spacer size="xs" />
              <Typography variant="h5">Heading 5 - List Item Title</Typography>
              <Spacer size="xs" />
              <Typography variant="h6">Heading 6 - Small Section</Typography>
              
              <Spacer size="md" />
              <Divider />
              <Spacer size="md" />
              
              <BodyText>
                Body 1 - This is the main readable text for paragraphs and content. 
                It has optimal line spacing for comfortable reading and meets WCAG 2.1 
                accessibility standards.
              </BodyText>
              
              <Spacer size="sm" />
              
              <SmallText>
                Body 2 - Secondary text for descriptions, metadata, and less important information.
              </SmallText>
              
              <Spacer size="sm" />
              
              <Caption>Caption - Small text for image descriptions and fine print</Caption>
              
              <Spacer size="sm" />
              
              <Typography variant="overline">Overline - Category Labels</Typography>
              
              <Spacer size="md" />
              
              {/* Specialized Text Types */}
              <Row justify="space-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <ErrorText>❌ Error message</ErrorText>
                <SuccessText>✅ Success message</SuccessText>
                <LinkText onPress={() => Alert.alert('Link pressed!')}>
                  🔗 Clickable link
                </LinkText>
              </Row>
            </Card>
            
            {/* Layout Components */}
            <Card elevation="light" style={{ marginBottom: 24 }}>
              <Heading2>📐 Layout Components</Heading2>
              <Spacer size="md" />
              
              {/* Row Layout Demo */}
              <SmallText color="textSecondary" style={{ marginBottom: 8 }}>
                Row Layout (Horizontal):
              </SmallText>
              <Row 
                gap="sm" 
                justify="space-between" 
                style={{ 
                  backgroundColor: theme.colors.surface, 
                  padding: 12,
                  borderRadius: 8 
                }}
              >
                <Card backgroundColor="primary" style={{ flex: 1, padding: 8 }}>
                  <Caption color="white" style={{ textAlign: 'center' }}>Item 1</Caption>
                </Card>
                <Card backgroundColor="secondary" style={{ flex: 1, padding: 8 }}>
                  <Caption color="white" style={{ textAlign: 'center' }}>Item 2</Caption>
                </Card>
                <Card backgroundColor="success" style={{ flex: 1, padding: 8 }}>
                  <Caption color="white" style={{ textAlign: 'center' }}>Item 3</Caption>
                </Card>
              </Row>
              
              <Spacer size="md" />
              
              {/* Column Layout Demo */}
              <SmallText color="textSecondary" style={{ marginBottom: 8 }}>
                Column Layout (Vertical):
              </SmallText>
              <Column 
                gap="xs"
                style={{ 
                  backgroundColor: theme.colors.surface,
                  padding: 12,
                  borderRadius: 8
                }}
              >
                <SmallText style={{ textAlign: 'center' }}>🥇 First item</SmallText>
                <Divider />
                <SmallText style={{ textAlign: 'center' }}>🥈 Second item</SmallText>
                <Divider />
                <SmallText style={{ textAlign: 'center' }}>🥉 Third item</SmallText>
              </Column>
            </Card>
            
            {/* Responsive Grid Demo */}
            <Card elevation="light">
              <Heading2>🏪 Product Grid (Responsive)</Heading2>
              <Spacer size="sm" />
              <SmallText color="textSecondary" style={{ marginBottom: 16 }}>
                This grid automatically adapts to your screen size. Try rotating your device!
              </SmallText>
            </Card>
            
          </Layout>
          
          {/* Grid Section (Outside of card for full width) */}
          <Layout padding="lg" style={{ paddingTop: 0 }}>
            <ResponsiveGrid
              data={demoProducts}
              minItemWidth={140}
              maxItemWidth={200}
              spacing="sm"
              renderItem={({ item }) => (
                <GridItem 
                  elevation="medium"
                  onPress={() => toggleLike(item.id)}
                >
                  <Column gap="xs">
                    <Row justify="space-between" align="center">
                      <Typography variant="overline" color="textSecondary">
                        {item.category}
                      </Typography>
                      <Typography 
                        variant="h4" 
                        color={likedItems.includes(item.id) ? 'error' : 'textSecondary'}
                      >
                        {likedItems.includes(item.id) ? '❤️' : '🤍'}
                      </Typography>
                    </Row>
                    
                    <Typography variant="h5" numberOfLines={2}>
                      {item.name}
                    </Typography>
                    
                    <Spacer flex={1} />
                    
                    <Row justify="space-between" align="center">
                      <Typography variant="h4" color="primary">
                        {item.price}
                      </Typography>
                      <Card 
                        backgroundColor="primary" 
                        style={{ paddingHorizontal: 8, paddingVertical: 4 }}
                      >
                        <Typography variant="caption" color="white">
                          ADD
                        </Typography>
                      </Card>
                    </Row>
                  </Column>
                </GridItem>
              )}
              keyExtractor={item => item.id.toString()}
            />
          </Layout>
          
          {/* Footer */}
          <Layout padding="lg">
            <Card elevation="light">
              <Center>
                <Typography variant="h6" style={{ marginBottom: 8 }}>
                  🎉 Design System Complete!
                </Typography>
                <Caption color="textSecondary" style={{ textAlign: 'center' }}>
                  All components automatically inherit theme colors, responsive sizing, 
                  and accessibility features. Ready to build amazing UI!
                </Caption>
              </Center>
            </Card>
            
            <Spacer size="xl" />
          </Layout>
          
        </ScrollView>
      </SafeLayout>
    </>
  )
}

/**
 * Root App with Theme Provider
 */
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
}

export default App