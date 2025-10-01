import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  ActivityIndicator,
  FlatList,
} from 'react-native';
// Removed native-specific imports that cause compilation errors in web-based environments
// import { PieChart } from 'react-native-chart-kit';
// import { LinearGradient } from 'expo-linear-gradient';
// import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
// import { supabase } from '../../lib/supabase';
// import { useAuth } from '../../context/AuthContext';
import { Student, Reward, Redemption, Goal, Achievement } from '../../types/database';

const { width: screenWidth } = Dimensions.get('window');


// --- MOCK DATA AND SERVICES (to replace external dependencies) ---

const MOCK_USER = { id: 'mock-user-123', name: 'Alex Doe' };

const MOCK_STUDENT_DATA: Student = {
  id: 'mock-user-123',
  name: 'Alex Doe',
  attendance_pct: 88,
  marks_pct: 76,
  remedial_participation: true,
  monthly_credits: 1250,
  created_at: new Date().toISOString(),
};

const MOCK_REWARDS_DATA: Reward[] = [
  { id: 1, title: 'Stationery Set', cost: 200, description: 'A cool set of pens and pencils.', created_at: new Date().toISOString() },
  { id: 2, title: 'Book Voucher', cost: 500, description: 'Get your favorite book.', created_at: new Date().toISOString() },
  { id: 3, title: 'Movie Ticket', cost: 750, description: 'A ticket to the cinema.', created_at: new Date().toISOString() },
  { id: 4, title: 'Cafeteria Meal', cost: 300, description: 'Enjoy a free meal.', created_at: new Date().toISOString() },
  { id: 5, title: 'T-Shirt', cost: 1000, description: 'A cool school t-shirt.', created_at: new Date().toISOString() },
  { id: 6, title: 'USB Drive', cost: 450, description: 'A 64GB USB drive.', created_at: new Date().toISOString() },
];

// Mock Redemption data needs to conform to the Redemption type, including the nested reward object.
const MOCK_REDEEMED_DATA: Redemption[] = [
    { id: 101, student_id: 'mock-user-123', reward_id: 1, created_at: new Date(Date.now() - 86400000 * 5).toISOString(), reward: MOCK_REWARDS_DATA[0] },
    { id: 102, student_id: 'mock-user-123', reward_id: 4, created_at: new Date(Date.now() - 86400000 * 2).toISOString(), reward: MOCK_REWARDS_DATA[3] }
];

// Mock for useAuth hook
const useAuth = () => ({ user: MOCK_USER });

// ---------------------- Custom Components (Simplified for Compatibility) ----------------------

const Card: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => {
  // Removed reanimated logic for compatibility
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
};

const ProgressBar: React.FC<{ value: number; color?: string }> = ({ value, color = '#6366F1' }) => {
  // Simplified progress bar without reanimated
  const clampedValue = Math.max(0, Math.min(100, value));
  return (
    <View style={styles.progressContainer}>
      <View style={[styles.progressBar, { backgroundColor: color, width: `${clampedValue}%` }]} />
    </View>
  );
};

const Badge: React.FC<{ label: string; color?: string, icon?: string }> = ({ label, color = '#10B981', icon = '🏆' }) => (
  <View style={[styles.badge, { backgroundColor: `${color}20`, borderColor: color }]}>
    <Text style={styles.badgeIcon}>{icon}</Text>
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

// Simplified GradientButton, now a regular button
const CustomButton: React.FC<{
  title: string;
  onPress: () => void;
  disabled?: boolean;
  colors?: string[];
  style?: any;
  icon?: string | null;
}> = ({ title, onPress, disabled = false, colors = ['#6366F1', '#8B5CF6'], style, icon = null }) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[styles.buttonContainer, style, { backgroundColor: disabled ? '#9CA3AF' : colors[0] }]}
    >
        <View style={styles.gradientButton}>
            {icon && <Text style={styles.buttonIcon}>{icon}</Text>}
            <Text style={[styles.buttonText, { opacity: disabled ? 0.6 : 1 }]}>
                {title}
            </Text>
        </View>
    </TouchableOpacity>
  );
};

// Placeholder for PieChart
const PieChartPlaceholder: React.FC<{data: any}> = ({data}) => (
    <View style={styles.pieChartPlaceholder}>
        <Text style={styles.pieChartPlaceholderText}>[ Pie Chart of Academic Impact ]</Text>
        {data.map((item: any) => (
             <View key={item.name} style={{flexDirection: 'row', alignItems: 'center', marginTop: 4}}>
                <View style={{width: 10, height: 10, borderRadius: 5, backgroundColor: item.color, marginRight: 8}} />
                <Text style={{color: '#6B7280'}}>{item.name}: {item.population}%</Text>
            </View>
        ))}
    </View>
);

// Simplified LinearGradient
const LinearGradient: React.FC<{ children: React.ReactNode; style?: any; colors: string[] }> = ({ children, style, colors }) => (
    <View style={[style, { backgroundColor: colors[0] }]}>
        {children}
    </View>
);


// ---------------------- Main Component ----------------------
const RewardsDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('progress');
  const [student, setStudent] = useState<Student | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [redeemed, setRedeemed] = useState<Redemption[]>([]);
  const [cart, setCart] = useState<Reward[]>([]);
  const [credits, setCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#EC4899', '#3B82F6'];

  // Fetch student, rewards, and redemption data using mock data
  useEffect(() => {
    const fetchData = () => {
      setLoading(true);
      // Simulate API call delay
      setTimeout(() => {
        if (!user?.id) {
          setLoading(false);
          return;
        }
        setStudent(MOCK_STUDENT_DATA);
        setCredits(MOCK_STUDENT_DATA.monthly_credits || 0);
        setRewards(MOCK_REWARDS_DATA);
        setRedeemed(MOCK_REDEEMED_DATA);
        setLoading(false);
      }, 1000);
    };

    fetchData();
  }, [user?.id, refreshing]);

  // Cart & Redemption Logic (adapted for mock data)
  const addToCart = (reward: Reward) => {
    if (!cart.find((r) => r.id === reward.id)) {
      setCart([...cart, reward]);
    }
  };

  const removeFromCart = (rewardId: number) => {
    setCart(cart.filter((r) => r.id !== rewardId));
  };

  const checkoutCart = () => {
    if (!student || !user?.id) return;
    const totalCost = cart.reduce((acc, r) => acc + r.cost, 0);
    if (totalCost > credits) {
      Alert.alert('Insufficient Credits', 'You do not have enough credits for this purchase.');
      return;
    }
    const newCredits = credits - totalCost;
    setCredits(newCredits);
    
    const newRedeemedItems = cart.map(item => ({
        ...item,
        id: Math.random() * 10000, // mock new redemption ID
        created_at: new Date().toISOString(),
        reward: item,
        student_id: user.id,
        reward_id: item.id
    }));

    setRedeemed(prev => [...newRedeemedItems, ...prev]);
    setCart([]);
    Alert.alert('Success!', 'Rewards redeemed successfully!');
  };

  // Data Processing (no changes needed here)
  const nudges = student
    ? [
        student.attendance_pct < 75
          ? '⚠️ Try to attend regularly! Aim for 90% this month.'
          : '✅ Great job on attendance! Keep it up!',
        student.marks_pct < 60
          ? '📖 Spend 30 minutes daily revising — it will help boost marks.'
          : '🎉 You are doing well in academics!',
        student.remedial_participation
          ? '👏 Attended remedial sessions — extra effort counts!'
          : 'Consider joining a remedial session for bonus credits.',
      ]
    : [];

  const chartData = student
    ? [
        { name: 'Attendance', population: student.attendance_pct, color: COLORS[0], legendFontColor: '#7F7F7F', legendFontSize: 15 },
        { name: 'Marks', population: student.marks_pct, color: COLORS[1], legendFontColor: '#7F7F7F', legendFontSize: 15 },
        { name: 'Remedial', population: student.remedial_participation ? 15 : 0, color: COLORS[2], legendFontColor: '#7F7F7F', legendFontSize: 15 },
      ]
    : [];

  const badges = student
    ? [
        { label: 'Consistent Learner', condition: student.attendance_pct >= 90, color: '#10B981' },
        { label: 'Active Participant', condition: student.remedial_participation, color: '#F59E0B' },
        { label: 'Scholar in Progress', condition: student.marks_pct >= 75, color: '#8B5CF6' },
      ]
    : [];

  const tabs = [
    { id: 'progress', label: 'Progress', icon: '📊' },
    { id: 'rewards', label: 'Rewards', icon: '🎁' },
    { id: 'nudges', label: 'AI Tips', icon: '🤖' },
    { id: 'impact', label: 'Impact', icon: '📈' },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading your rewards...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user || !student) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>No Data Available</Text>
          <Text style={styles.noDataSubtext}>Please log in or check your student profile.</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render Functions
  const renderProgressTab = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Card>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.headerGradient}>
          <Text style={styles.cardTitle}>Smart Progress Tracking</Text>
          <Text style={styles.cardSubtitle}>Track your learning journey</Text>
        </LinearGradient>
        
        <View style={styles.cardContent}>
          <View style={styles.progressItem}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>📚 Attendance</Text>
              <Text style={styles.progressValue}>{student.attendance_pct}%</Text>
            </View>
            <ProgressBar value={student.attendance_pct} color="#10B981" />
          </View>
          <View style={styles.progressItem}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>🎯 Marks</Text>
              <Text style={styles.progressValue}>{student.marks_pct}%</Text>
            </View>
            <ProgressBar value={student.marks_pct} color="#F59E0B" />
          </View>
          <View style={styles.progressItem}>
            <Text style={styles.progressLabel}>
              🔥 Remedial: {student.remedial_participation ? 'Active' : 'Inactive'}
            </Text>
          </View>
          <View style={styles.creditsContainer}>
            <LinearGradient colors={['#10B981', '#059669']} style={styles.creditsGradient}>
              <Text style={styles.creditsLabel}>Total Credits</Text>
              <Text style={styles.creditsValue}>{credits}</Text>
            </LinearGradient>
          </View>
          <View style={styles.badgesContainer}>
            {badges.map((badge, i) => badge.condition && <Badge key={i} label={badge.label} color={badge.color} />)}
          </View>
        </View>
      </Card>
    </ScrollView>
  );

  const renderRewardsTab = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Card>
        <LinearGradient colors={['#F59E0B', '#D97706']} style={styles.headerGradient}>
          <Text style={styles.cardTitle}>Redeem Rewards</Text>
          <Text style={styles.cardSubtitle}>Credits Available: {credits}</Text>
        </LinearGradient>
        <View style={styles.cardContent}>
          <FlatList
            data={rewards}
            numColumns={2}
            scrollEnabled={false}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.rewardItem}>
                <LinearGradient colors={['#F3F4F6', '#E5E7EB']} style={styles.rewardCard}>
                  <Text style={styles.rewardTitle}>{item.title}</Text>
                  <Text style={styles.rewardCost}>{item.cost} credits</Text>
                  <CustomButton
                    title={cart.find((c) => c.id === item.id) ? '✓ Added' : 'Add to Cart'}
                    onPress={() => addToCart(item)}
                    disabled={cart.some((c) => c.id === item.id)}
                    style={styles.addButton}
                    colors={cart.some((c) => c.id === item.id) ? ['#10B981', '#059669'] : ['#6366F1', '#8B5CF6']}
                  />
                </LinearGradient>
              </View>
            )}
          />

          {cart.length > 0 && (
            <Card style={styles.cartContainer}>
              <Text style={styles.cartTitle}>🛒 Cart ({cart.length} items)</Text>
              {cart.map((item) => (
                <View key={item.id} style={styles.cartItem}>
                  <View>
                    <Text style={styles.cartItemName}>{item.title}</Text>
                    <Text style={styles.cartItemCost}>{item.cost} credits</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeFromCart(item.id)} style={styles.removeButton}>
                    <Text style={styles.removeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <View style={styles.cartFooter}>
                <Text style={styles.cartTotal}>Total: {cart.reduce((sum, r) => sum + r.cost, 0)} credits</Text>
                <CustomButton title="Checkout" onPress={checkoutCart} colors={['#10B981', '#059669']} />
              </View>
            </Card>
          )}

          {redeemed.length > 0 && (
            <View style={styles.redeemedSection}>
              <Text style={styles.sectionTitle}>✅ Redeemed Rewards</Text>
              {redeemed.slice(0, 5).map((item) => (
                <View key={item.id} style={styles.redeemedItem}>
                  <Text style={styles.redeemedText}>{item.reward?.title || 'Reward'}</Text>
                  <Text style={styles.redeemedDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Card>
    </ScrollView>
  );

  const renderNudgesTab = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Card>
        <LinearGradient colors={['#8B5CF6', '#7C3AED']} style={styles.headerGradient}>
          <Text style={styles.cardTitle}>AI Nudges</Text>
          <Text style={styles.cardSubtitle}>Personalized tips for success</Text>
        </LinearGradient>
        <View style={styles.cardContent}>
          {nudges.map((nudge, i) => (
            <View key={i} style={styles.nudgeItem}>
              <Text style={styles.nudgeText}>{nudge}</Text>
            </View>
          ))}
          <CustomButton
            title="Share with Parents"
            icon="📱"
            onPress={() => Alert.alert('Feature Coming Soon', 'SMS sharing will be available soon!')}
            style={styles.shareButton}
            colors={['#059669', '#047857']}
          />
        </View>
      </Card>
    </ScrollView>
  );

  const renderImpactTab = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Card>
        <LinearGradient colors={['#EC4899', '#BE185D']} style={styles.headerGradient}>
          <Text style={styles.cardTitle}>Impact Dashboard</Text>
          <Text style={styles.cardSubtitle}>Your Academic Snapshot</Text>
        </LinearGradient>
        <View style={styles.cardContent}>
          {chartData.some(item => item.population > 0) ? (
            <>
              <PieChartPlaceholder data={chartData.filter(item => item.population > 0)} />
              <View style={styles.impactSummary}>
                <LinearGradient colors={['#F3F4F6', '#E5E7EB']} style={styles.summaryCard}>
                  <Text style={styles.summaryText}>🎉 This month you earned {student.monthly_credits} credits!</Text>
                  <Text style={styles.summarySubtext}>Keep up the great work and continue your learning journey!</Text>
                </LinearGradient>
              </View>
            </>
          ) : (
            <View style={styles.noDataContainer}>
              <Text style={styles.noDataText}>📊 No data available yet</Text>
              <Text style={styles.noDataSubtext}>Start attending classes to see your impact!</Text>
            </View>
          )}
        </View>
      </Card>
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'progress': return renderProgressTab();
      case 'rewards': return renderRewardsTab();
      case 'nudges': return renderNudgesTab();
      case 'impact': return renderImpactTab();
      default: return renderProgressTab();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
        <Text style={styles.headerTitle}>🎁 Rewards Dashboard</Text>
        <Text style={styles.headerSubtitle}>Hello, {student.name || 'Student'}!</Text>
      </LinearGradient>
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.activeTab]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.content}>{renderTabContent()}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 16, fontSize: 16, color: '#6B7280' },
    header: { paddingVertical: 24, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
    headerSubtitle: { fontSize: 16, color: '#E5E7EB', textAlign: 'center', marginTop: 4 },
    tabContainer: { paddingVertical: 16, paddingHorizontal: 20 },
    tab: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, marginRight: 12, borderRadius: 16, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
    activeTab: { backgroundColor: '#6366F1' },
    tabIcon: { fontSize: 18, marginRight: 8 },
    tabText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
    activeTabText: { color: '#FFFFFF' },
    content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
    card: { backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, overflow: 'hidden' },
    headerGradient: { paddingVertical: 20, paddingHorizontal: 20 },
    cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
    cardSubtitle: { fontSize: 14, color: '#E5E7EB', marginTop: 4 },
    cardContent: { padding: 20 },
    progressItem: { marginBottom: 20 },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    progressLabel: { fontSize: 16, fontWeight: '600', color: '#374151' },
    progressValue: { fontSize: 16, fontWeight: 'bold', color: '#6366F1' },
    progressContainer: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
    progressBar: { height: '100%', borderRadius: 4 },
    creditsContainer: { marginVertical: 20 },
    creditsGradient: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center' },
    creditsLabel: { fontSize: 14, color: '#FFFFFF', opacity: 0.9 },
    creditsValue: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF', marginTop: 4 },
    badgesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    badge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1 },
    badgeIcon: { fontSize: 14, marginRight: 6 },
    badgeText: { fontSize: 12, fontWeight: '600' },
    rewardItem: { flex: 1, margin: 8 },
    rewardCard: { padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: '#F3F4F6' },
    rewardTitle: { fontSize: 14, fontWeight: '600', color: '#374151', textAlign: 'center', marginBottom: 8, height: 35 },
    rewardCost: { fontSize: 12, color: '#6B7280', marginBottom: 12 },
    buttonContainer: { borderRadius: 8, overflow: 'hidden' },
    gradientButton: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
    buttonIcon: { color: '#FFFFFF', marginRight: 8 },
    buttonText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
    addButton: { marginTop: 8, width: '100%' },
    cartContainer: { marginTop: 16, backgroundColor: '#F9FAFB', padding: 16 },
    cartTitle: { fontSize: 16, fontWeight: 'bold', color: '#374151', marginBottom: 12 },
    cartItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
    cartItemName: { fontSize: 14, fontWeight: '600', color: '#374151' },
    cartItemCost: { fontSize: 12, color: '#6B7280' },
    removeButton: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
    removeButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
    cartFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
    cartTotal: { fontSize: 16, fontWeight: 'bold', color: '#374151' },
    redeemedSection: { marginTop: 24 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#374151', marginBottom: 12 },
    redeemedItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    redeemedText: { fontSize: 14, color: '#374151' },
    redeemedDate: { fontSize: 12, color: '#6B7280' },
    nudgeItem: { backgroundColor: '#FEF3C7', padding: 16, borderRadius: 12, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#F59E0B' },
    nudgeText: { fontSize: 14, color: '#92400E', lineHeight: 20 },
    shareButton: { marginTop: 16 },
    impactSummary: { marginTop: 20 },
    summaryCard: { padding: 20, borderRadius: 12, alignItems: 'center', backgroundColor: '#F3F4F6' },
    summaryText: { fontSize: 16, fontWeight: 'bold', color: '#374151', textAlign: 'center' },
    summarySubtext: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 8 },
    noDataContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
    noDataText: { fontSize: 18, fontWeight: '600', color: '#6B7280' },
    noDataSubtext: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', marginTop: 8, lineHeight: 20 },
    pieChartPlaceholder: { 
        backgroundColor: '#F3F4F6', 
        padding: 20, 
        borderRadius: 12, 
        alignItems: 'center', 
        justifyContent: 'center',
        height: 220,
    },
    pieChartPlaceholderText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#6B7280',
        marginBottom: 10,
    }
});

export default RewardsDashboard;

